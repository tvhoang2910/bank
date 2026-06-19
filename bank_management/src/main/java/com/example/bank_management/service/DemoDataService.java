package com.example.bank_management.service;

import com.example.bank_management.model.Car;
import com.example.bank_management.model.CarStatus;
import com.example.bank_management.model.Customer;
import com.example.bank_management.model.Driver;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class DemoDataService {
    private static final String DEMO_CUSTOMER_PASSWORD = "27092005";

    private final InMemoryDataStore dataStore;
    private final AuthService authService;
    private final PasswordEncoder passwordEncoder;

    public DemoDataService(
            InMemoryDataStore dataStore,
            AuthService authService,
            PasswordEncoder passwordEncoder
    ) {
        this.dataStore = dataStore;
        this.authService = authService;
        this.passwordEncoder = passwordEncoder;
    }

    public void seedIfNeeded() {
        if (hasAnyStoredData()) {
            return;
        }

        seedDemoData();
    }

    public void resetAndSeed() {
        dataStore.reset();
        authService.resetSessions();
        seedDemoData();
    }

    private void seedDemoData() {
        addDemoCars();
        addDemoDrivers();
        addDemoCustomers();
    }

    private boolean hasAnyStoredData() {
        return !dataStore.cars().isEmpty()
                || !dataStore.drivers().isEmpty()
                || !dataStore.customers().isEmpty();
    }

    private void addDemoCars() {
        dataStore.addCar(createCar("SUV", "51K-88888", 7, "Airport transfer ready", CarStatus.FREE));
        dataStore.addCar(createCar("Sedan", "30A-12345", 4, "Quiet city ride", CarStatus.FREE));
        dataStore.addCar(createCar("Van", "29B-68686", 16, "Team shuttle service", CarStatus.FREE));
    }

    private void addDemoDrivers() {
        dataStore.addDriver(createDriver("Nguyen Minh", "0901111111", "DRV-001", 4.9));
        dataStore.addDriver(createDriver("Tran Lan", "0902222222", "DRV-002", 4.7));
        dataStore.addDriver(createDriver("Pham Khoa", "0903333333", "DRV-003", 4.5));
    }

    private void addDemoCustomers() {
        dataStore.addCustomer(createCustomer("Demo Customer", "demo@carbooking.local", "0909990001"));
        dataStore.addCustomer(createCustomer("Le Thu", "lethu@carbooking.local", "0909990002"));
    }

    private Car createCar(String type, String licenseNumber, int seats, String description, CarStatus status) {
        Car car = new Car();
        car.setType(type);
        car.setLicenseNumber(licenseNumber);
        car.setSeats(seats);
        car.setDescription(description);
        car.setStatus(status);
        return car;
    }

    private Driver createDriver(String name, String phone, String licenseNumber, double ratingPoint) {
        Driver driver = new Driver();
        driver.setName(name);
        driver.setPhone(phone);
        driver.setLicenseNumber(licenseNumber);
        driver.setRatingPoint(ratingPoint);
        return driver;
    }

    private Customer createCustomer(String name, String email, String phone) {
        Customer customer = new Customer();
        customer.setName(name);
        customer.setEmail(email);
        customer.setPhone(phone);
        customer.setPasswordHash(passwordEncoder.encode(DEMO_CUSTOMER_PASSWORD));
        return customer;
    }
}
