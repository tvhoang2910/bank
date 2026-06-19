package com.example.bank_management.dto;

import com.example.bank_management.model.Booking;
import com.example.bank_management.model.Car;
import com.example.bank_management.model.Customer;
import com.example.bank_management.model.Driver;

public final class Mapper {
    private Mapper() {
    }

    public static CarResponse toResponse(Car car) {
        return new CarResponse(
                car.getId(),
                car.getType(),
                car.getLicenseNumber(),
                car.getSeats(),
                car.getDescription(),
                car.getStatus()
        );
    }

    public static DriverResponse toResponse(Driver driver) {
        return new DriverResponse(
                driver.getId(),
                driver.getName(),
                driver.getPhone(),
                driver.getLicenseNumber(),
                driver.getRatingPoint()
        );
    }

    public static CustomerResponse toResponse(Customer customer) {
        return new CustomerResponse(
                customer.getId(),
                customer.getName(),
                customer.getEmail(),
                customer.getPhone()
        );
    }

    public static BookingResponse toResponse(Booking booking) {
        return new BookingResponse(
                booking.getId(),
                toResponse(booking.getCustomer()),
                toResponse(booking.getCar()),
                toResponse(booking.getDriver()),
                booking.getDescription(),
                booking.getStatus(),
                booking.getCreatedAt()
        );
    }
}
