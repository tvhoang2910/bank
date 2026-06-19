package com.example.bank_management;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.example.bank_management.dto.AuthRequest;
import com.example.bank_management.dto.AuthResponse;
import com.example.bank_management.dto.BookingRequest;
import com.example.bank_management.dto.CustomerRequest;
import com.example.bank_management.model.Car;
import com.example.bank_management.model.CarStatus;
import com.example.bank_management.model.Customer;
import com.example.bank_management.model.Driver;
import com.example.bank_management.service.AuthService;
import com.example.bank_management.service.BookingService;
import com.example.bank_management.service.ForbiddenException;
import com.example.bank_management.service.InMemoryDataStore;
import com.example.bank_management.service.UnauthorizedException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class AuthorizationIntegrationTest {
    private final AuthService authService;
    private final BookingService bookingService;
    private final InMemoryDataStore dataStore;

    @Autowired
    AuthorizationIntegrationTest(
            AuthService authService,
            BookingService bookingService,
            InMemoryDataStore dataStore
    ) {
        this.authService = authService;
        this.bookingService = bookingService;
        this.dataStore = dataStore;
    }

    @BeforeEach
    void setUp() {
        dataStore.reset();
    }

    @Test
    void customerTokenCannotPassAdminGuard() {
        AuthResponse customerAuth = authService.register(new CustomerRequest(
                "Customer One",
                "customer1@example.com",
                "0901000001",
                "secret123"
        ));

        assertThatThrownBy(() -> authService.requireAdmin("Bearer " + customerAuth.token()))
                .isInstanceOf(ForbiddenException.class)
                .hasMessage("Admin access required");
    }

    @Test
    void adminTokenPassesAdminGuardAndCustomerKeepsOwnAssignedDriver() {
        Car car = new Car();
        car.setType("SUV");
        car.setLicenseNumber("51A-00001");
        car.setSeats(7);
        car.setDescription("Priority ride");
        car.setStatus(CarStatus.FREE);
        dataStore.addCar(car);

        Driver driver = new Driver();
        driver.setName("Nguyen Minh");
        driver.setPhone("0901111111");
        driver.setLicenseNumber("DRV-001");
        driver.setRatingPoint(4.9);
        dataStore.addDriver(driver);

        AuthResponse customerAuth = authService.register(new CustomerRequest(
                "Customer Two",
                "customer2@example.com",
                "0901000002",
                "secret123"
        ));
        Customer customer = authService.requireCustomer("Bearer " + customerAuth.token());
        bookingService.create(customer, new BookingRequest("Airport pickup"));

        AuthResponse adminAuth = authService.loginAdmin(new AuthRequest("admin@carbooking.local", "27092005"));

        assertThatCode(() -> authService.requireAdmin("Bearer " + adminAuth.token())).doesNotThrowAnyException();
        assertThat(bookingService.listMine(customer))
                .hasSize(1)
                .first()
                .satisfies(booking -> {
                    assertThat(booking.getCustomer().getName()).isEqualTo("Customer Two");
                    assertThat(booking.getDriver().getName()).isEqualTo("Nguyen Minh");
                });
    }

    @Test
    void adminGuardRequiresLogin() {
        assertThatThrownBy(() -> authService.requireAdmin(null))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessage("Login required");
    }
}
