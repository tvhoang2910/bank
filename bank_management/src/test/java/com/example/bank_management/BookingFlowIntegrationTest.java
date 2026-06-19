package com.example.bank_management;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.example.bank_management.dto.AuthResponse;
import com.example.bank_management.dto.BookingRequest;
import com.example.bank_management.dto.CustomerRequest;
import com.example.bank_management.model.Booking;
import com.example.bank_management.model.BookingStatus;
import com.example.bank_management.model.Car;
import com.example.bank_management.model.CarStatus;
import com.example.bank_management.model.Customer;
import com.example.bank_management.model.Driver;
import com.example.bank_management.service.AuthService;
import com.example.bank_management.service.BookingService;
import com.example.bank_management.service.BusinessException;
import com.example.bank_management.service.InMemoryDataStore;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class BookingFlowIntegrationTest {
    private final AuthService authService;
    private final BookingService bookingService;
    private final InMemoryDataStore dataStore;

    @Autowired
    BookingFlowIntegrationTest(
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
    void createBookingAssignsFreeCarAndHighestRatedDriverThenCancelReleasesCar() {
        Car car = new Car();
        car.setType("SUV");
        car.setLicenseNumber("51A-12345");
        car.setSeats(7);
        car.setDescription("Family car");
        car.setStatus(CarStatus.FREE);
        dataStore.addCar(car);

        Driver lowRatedDriver = driver("Driver Low", "D-low", 3.7);
        Driver highRatedDriver = driver("Driver High", "D-high", 4.9);
        dataStore.addDriver(lowRatedDriver);
        dataStore.addDriver(highRatedDriver);

        AuthResponse auth = authService.register(new CustomerRequest(
                "Nguyen Van A",
                "a@example.com",
                "0900000000",
                "secret123"
        ));
        Customer customer = authService.requireCustomer("Bearer " + auth.token());

        Booking booking = bookingService.create(customer, new BookingRequest("Go to airport"));

        assertThat(booking.getStatus()).isEqualTo(BookingStatus.CREATED);
        assertThat(booking.getDriver().getName()).isEqualTo("Driver High");
        assertThat(booking.getCar().getStatus()).isEqualTo(CarStatus.BOOKED);
        assertThat(car.getStatus()).isEqualTo(CarStatus.BOOKED);

        Booking cancelled = bookingService.cancel(customer, booking.getId());

        assertThat(cancelled.getStatus()).isEqualTo(BookingStatus.CANCELLED);
        assertThat(car.getStatus()).isEqualTo(CarStatus.FREE);
    }

    @Test
    void createBookingFailsWhenNoFreeCarAvailable() {
        Driver driver = driver("Driver Only", "D-only", 4.2);
        dataStore.addDriver(driver);
        AuthResponse auth = authService.register(new CustomerRequest(
                "Tran Van B",
                "b@example.com",
                "0911111111",
                "secret123"
        ));
        Customer customer = authService.requireCustomer("Bearer " + auth.token());

        assertThatThrownBy(() -> bookingService.create(customer, new BookingRequest("Need a car")))
                .isInstanceOf(BusinessException.class)
                .hasMessage("No free car available");
    }

    private static Driver driver(String name, String licenseNumber, double ratingPoint) {
        Driver driver = new Driver();
        driver.setName(name);
        driver.setPhone("09" + Math.round(ratingPoint * 1000000));
        driver.setLicenseNumber(licenseNumber);
        driver.setRatingPoint(ratingPoint);
        return driver;
    }
}
