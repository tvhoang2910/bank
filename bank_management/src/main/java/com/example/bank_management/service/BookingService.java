package com.example.bank_management.service;

import com.example.bank_management.dto.BookingRequest;
import com.example.bank_management.model.Booking;
import com.example.bank_management.model.BookingStatus;
import com.example.bank_management.model.Car;
import com.example.bank_management.model.CarStatus;
import com.example.bank_management.model.Customer;
import com.example.bank_management.model.Driver;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class BookingService {
    private final InMemoryDataStore dataStore;

    public BookingService(InMemoryDataStore dataStore) {
        this.dataStore = dataStore;
    }

    public List<Booking> list(String search) {
        String keyword = normalize(search);
        List<Booking> results = new ArrayList<>();
        List<Booking> allBookings = dataStore.bookings();
        for (int index = allBookings.size() - 1; index >= 0; index--) {
            Booking booking = allBookings.get(index);
            if (matchesSearch(booking, keyword)) {
                results.add(booking);
            }
        }
        return results;
    }

    public Booking get(Long id) {
        for (Booking booking : dataStore.bookings()) {
            if (sameId(booking.getId(), id)) {
                return booking;
            }
        }
        throw new NotFoundException("Booking not found");
    }

    public List<Booking> listMine(Customer customer) {
        List<Booking> results = new ArrayList<>();
        List<Booking> allBookings = dataStore.bookings();
        for (int index = allBookings.size() - 1; index >= 0; index--) {
            Booking booking = allBookings.get(index);
            if (sameId(booking.getCustomer().getId(), customer.getId())) {
                results.add(booking);
            }
        }
        return results;
    }

    public Booking create(Customer customer, BookingRequest request) {
        Car car = findFirstFreeCar();
        if (car == null) {
            throw new BusinessException("No free car available");
        }

        Driver driver = findBestDriver();
        if (driver == null) {
            throw new BusinessException("No driver available");
        }

        Booking booking = new Booking();
        booking.setCustomer(customer);
        booking.setCar(car);
        booking.setDriver(driver);
        booking.setDescription(request == null ? null : request.description());
        booking.setStatus(BookingStatus.CREATED);

        car.setStatus(CarStatus.BOOKED);
        return dataStore.addBooking(booking);
    }

    public Booking cancel(Customer customer, Long bookingId) {
        Booking booking = get(bookingId);
        if (!booking.getCustomer().getId().equals(customer.getId())) {
            throw new BusinessException("Cannot cancel another customer's booking");
        }
        if (booking.getStatus() == BookingStatus.COMPLETED) {
            throw new BusinessException("Completed booking cannot be cancelled");
        }
        booking.setStatus(BookingStatus.CANCELLED);
        booking.getCar().setStatus(CarStatus.FREE);
        return booking;
    }

    public Booking updateStatus(Long bookingId, BookingStatus status) {
        Booking booking = get(bookingId);
        booking.setStatus(status);
        if (status == BookingStatus.CANCELLED || status == BookingStatus.COMPLETED) {
            booking.getCar().setStatus(CarStatus.FREE);
        } else {
            booking.getCar().setStatus(CarStatus.BOOKED);
        }
        return booking;
    }

    public void delete(Long id) {
        dataStore.removeBooking(get(id));
    }

    private boolean matchesSearch(Booking booking, String keyword) {
        if (keyword.isBlank()) {
            return true;
        }
        return contains(booking.getDescription(), keyword)
                || contains(booking.getStatus().name(), keyword)
                || contains(booking.getCustomer().getName(), keyword)
                || contains(booking.getCustomer().getEmail(), keyword)
                || contains(booking.getCar().getLicenseNumber(), keyword)
                || contains(booking.getDriver().getName(), keyword);
    }

    private Car findFirstFreeCar() {
        for (Car car : dataStore.cars()) {
            if (car.getStatus() == CarStatus.FREE) {
                return car;
            }
        }
        return null;
    }

    private Driver findBestDriver() {
        Driver bestDriver = null;
        for (Driver driver : dataStore.drivers()) {
            if (bestDriver == null) {
                bestDriver = driver;
                continue;
            }
            if (driver.getRatingPoint() > bestDriver.getRatingPoint()) {
                bestDriver = driver;
            }
        }
        return bestDriver;
    }

    private static boolean contains(String value, String keyword) {
        return value != null && value.toLowerCase().contains(keyword);
    }

    private static boolean sameId(Long firstId, Long secondId) {
        if (firstId == null) {
            return secondId == null;
        }
        return firstId.equals(secondId);
    }

    private static String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase();
    }
}
