package com.example.bank_management.service;

import com.example.bank_management.dto.DriverRequest;
import com.example.bank_management.model.Driver;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class DriverService {
    private final InMemoryDataStore dataStore;

    public DriverService(InMemoryDataStore dataStore) {
        this.dataStore = dataStore;
    }

    public List<Driver> list(String search) {
        String keyword = normalize(search);
        List<Driver> results = new ArrayList<>();
        for (Driver driver : dataStore.drivers()) {
            if (matchesSearch(driver, keyword)) {
                results.add(driver);
            }
        }
        return results;
    }

    public Driver get(Long id) {
        for (Driver driver : dataStore.drivers()) {
            if (sameId(driver.getId(), id)) {
                return driver;
            }
        }
        throw new NotFoundException("Driver not found");
    }

    public Driver create(DriverRequest request) {
        Driver driver = new Driver();
        apply(driver, request);
        ensureUniqueLicense(driver.getLicenseNumber(), null);
        return dataStore.addDriver(driver);
    }

    public Driver update(Long id, DriverRequest request) {
        Driver driver = get(id);
        apply(driver, request);
        ensureUniqueLicense(driver.getLicenseNumber(), id);
        return driver;
    }

    public void delete(Long id) {
        dataStore.removeDriver(get(id));
    }

    public Driver updateRating(Long id, double ratingPoint) {
        Driver driver = get(id);
        driver.setRatingPoint(ratingPoint);
        return driver;
    }

    private void apply(Driver driver, DriverRequest request) {
        requireText(request.name(), "Driver name is required");
        requireText(request.phone(), "Driver phone is required");
        requireText(request.licenseNumber(), "Driver license number is required");
        driver.setName(request.name().trim());
        driver.setPhone(request.phone().trim());
        driver.setLicenseNumber(request.licenseNumber().trim());
        driver.setRatingPoint(request.ratingPoint());
    }

    private boolean matchesSearch(Driver driver, String keyword) {
        if (keyword.isBlank()) {
            return true;
        }
        return contains(driver.getName(), keyword)
                || contains(driver.getPhone(), keyword)
                || contains(driver.getLicenseNumber(), keyword)
                || String.valueOf(driver.getRatingPoint()).contains(keyword);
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
        for (Driver existing : dataStore.drivers()) {
            if (sameId(existing.getId(), currentId)) {
                continue;
            }
            if (existing.getLicenseNumber() == null) {
                continue;
            }
            String existingLicense = existing.getLicenseNumber().trim().toLowerCase();
            if (existingLicense.equals(normalized)) {
                throw new BusinessException("Driver license number already exists");
            }
        }
    }
}
