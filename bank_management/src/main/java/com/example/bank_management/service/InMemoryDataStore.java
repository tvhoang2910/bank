package com.example.bank_management.service;

import com.example.bank_management.model.Booking;
import com.example.bank_management.model.Car;
import com.example.bank_management.model.Customer;
import com.example.bank_management.model.Driver;
import java.time.LocalDateTime;
import java.util.ArrayList;
import org.springframework.stereotype.Component;

@Component
public class InMemoryDataStore {
    private final ArrayList<Car> cars = new ArrayList<>();
    private final ArrayList<Driver> drivers = new ArrayList<>();
    private final ArrayList<Customer> customers = new ArrayList<>();
    private final ArrayList<Booking> bookings = new ArrayList<>();

    private long carSequence = 1;
    private long driverSequence = 1;
    private long customerSequence = 1;
    private long bookingSequence = 1;

    public ArrayList<Car> cars() {
        return cars;
    }

    public ArrayList<Driver> drivers() {
        return drivers;
    }

    public ArrayList<Customer> customers() {
        return customers;
    }

    public ArrayList<Booking> bookings() {
        return bookings;
    }

    public Car addCar(Car car) {
        car.setId(carSequence);
        carSequence++;
        cars.add(car);
        return car;
    }

    public Driver addDriver(Driver driver) {
        driver.setId(driverSequence);
        driverSequence++;
        drivers.add(driver);
        return driver;
    }

    public Customer addCustomer(Customer customer) {
        customer.setId(customerSequence);
        customerSequence++;
        customers.add(customer);
        return customer;
    }

    public Booking addBooking(Booking booking) {
        booking.setId(bookingSequence);
        bookingSequence++;
        if (booking.getCreatedAt() == null) {
            booking.setCreatedAt(LocalDateTime.now());
        }
        bookings.add(booking);
        return booking;
    }

    public void removeCar(Car car) {
        cars.remove(car);
    }

    public void removeDriver(Driver driver) {
        drivers.remove(driver);
    }

    public void removeCustomer(Customer customer) {
        customers.remove(customer);
    }

    public void removeBooking(Booking booking) {
        bookings.remove(booking);
    }

    public void reset() {
        cars.clear();
        drivers.clear();
        customers.clear();
        bookings.clear();
        carSequence = 1;
        driverSequence = 1;
        customerSequence = 1;
        bookingSequence = 1;
    }
}
