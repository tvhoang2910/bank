package com.example.bank_management.service;

import com.example.bank_management.dto.CarRequest;
import com.example.bank_management.model.Car;
import com.example.bank_management.model.CarStatus;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class CarService {
    private final InMemoryDataStore dataStore;

    public CarService(InMemoryDataStore dataStore) {
        this.dataStore = dataStore;
    }

    public List<Car> list(String search) {
        String keyword = normalize(search);
        List<Car> results = new ArrayList<>();
        for (Car car : dataStore.cars()) {
            if (matchesSearch(car, keyword)) {
                results.add(car);
            }
        }
        return results;
    }

    public List<Car> available() {
        List<Car> results = new ArrayList<>();
        for (Car car : dataStore.cars()) {
            if (car.getStatus() == CarStatus.FREE) {
                results.add(car);
            }
        }
        return results;
    }

    public Car get(Long id) {
        for (Car car : dataStore.cars()) {
            if (sameId(car.getId(), id)) {
                return car;
            }
        }
        throw new NotFoundException("Car not found");
    }

    public Car create(CarRequest request) {
        Car car = new Car();
        apply(car, request);
        ensureUniqueLicense(car.getLicenseNumber(), null);
        return dataStore.addCar(car);
    }

    public Car update(Long id, CarRequest request) {
        Car car = get(id);
        apply(car, request);
        ensureUniqueLicense(car.getLicenseNumber(), id);
        return car;
    }

    public void delete(Long id) {
        dataStore.removeCar(get(id));
    }

    public Car updateStatus(Long id, CarStatus status) {
        Car car = get(id);
        car.setStatus(status);
        return car;
    }

    private void apply(Car car, CarRequest request) {
        requireText(request.type(), "Car type is required");
        requireText(request.licenseNumber(), "License number is required");
        if (request.seats() <= 0) {
            throw new BusinessException("Seats must be greater than zero");
        }
        car.setType(request.type().trim());
        car.setLicenseNumber(request.licenseNumber().trim());
        car.setSeats(request.seats());
        car.setDescription(request.description());
        car.setStatus(request.status() == null ? CarStatus.FREE : request.status());
    }

    private boolean matchesSearch(Car car, String keyword) {
        if (keyword.isBlank()) {
            return true;
        }
        return contains(car.getType(), keyword)
                || contains(car.getLicenseNumber(), keyword)
                || contains(car.getDescription(), keyword)
                || contains(car.getStatus().name(), keyword);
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

    private static void requireText(String value, String message) {
        if (value == null || value.trim().isBlank()) {
            throw new BusinessException(message);
        }
    }

    private void ensureUniqueLicense(String licenseNumber, Long currentId) {
        String normalized = licenseNumber.trim().toLowerCase();
        for (Car existing : dataStore.cars()) {
            if (sameId(existing.getId(), currentId)) {
                continue;
            }
            if (existing.getLicenseNumber() == null) {
                continue;
            }
            String existingLicense = existing.getLicenseNumber().trim().toLowerCase();
            if (existingLicense.equals(normalized)) {
                throw new BusinessException("License number already exists");
            }
        }
    }
}
