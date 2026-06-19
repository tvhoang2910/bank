package com.example.bank_management.controller;

import com.example.bank_management.dto.CarRequest;
import com.example.bank_management.dto.CarResponse;
import com.example.bank_management.dto.Mapper;
import com.example.bank_management.dto.StatusUpdateRequest;
import com.example.bank_management.model.Car;
import com.example.bank_management.model.CarStatus;
import com.example.bank_management.service.AuthService;
import com.example.bank_management.service.BusinessException;
import com.example.bank_management.service.CarService;
import java.util.ArrayList;
import java.util.List;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class CarController {
    private final CarService carService;
    private final AuthService authService;

    public CarController(CarService carService, AuthService authService) {
        this.carService = carService;
        this.authService = authService;
    }

    @GetMapping("/cars/available")
    List<CarResponse> availableCars() {
        return toCarResponses(carService.available());
    }

    @GetMapping("/admin/cars")
    List<CarResponse> list(
            @org.springframework.web.bind.annotation.RequestHeader(value = "Authorization", required = false)
            String authorization,
            @RequestParam(defaultValue = "") String search
    ) {
        authService.requireAdmin(authorization);
        return toCarResponses(carService.list(search));
    }

    @GetMapping("/admin/cars/{id}")
    CarResponse get(
            @org.springframework.web.bind.annotation.RequestHeader(value = "Authorization", required = false)
            String authorization,
            @PathVariable Long id
    ) {
        authService.requireAdmin(authorization);
        return Mapper.toResponse(carService.get(id));
    }

    @PostMapping("/admin/cars")
    CarResponse create(
            @org.springframework.web.bind.annotation.RequestHeader(value = "Authorization", required = false)
            String authorization,
            @RequestBody CarRequest request
    ) {
        authService.requireAdmin(authorization);
        return Mapper.toResponse(carService.create(request));
    }

    @PutMapping("/admin/cars/{id}")
    CarResponse update(
            @org.springframework.web.bind.annotation.RequestHeader(value = "Authorization", required = false)
            String authorization,
            @PathVariable Long id,
            @RequestBody CarRequest request
    ) {
        authService.requireAdmin(authorization);
        return Mapper.toResponse(carService.update(id, request));
    }

    @PatchMapping("/admin/cars/{id}/status")
    CarResponse updateStatus(
            @org.springframework.web.bind.annotation.RequestHeader(value = "Authorization", required = false)
            String authorization,
            @PathVariable Long id,
            @RequestBody StatusUpdateRequest request
    ) {
        authService.requireAdmin(authorization);
        return Mapper.toResponse(carService.updateStatus(id, parseStatus(request.status())));
    }

    @DeleteMapping("/admin/cars/{id}")
    void delete(
            @org.springframework.web.bind.annotation.RequestHeader(value = "Authorization", required = false)
            String authorization,
            @PathVariable Long id
    ) {
        authService.requireAdmin(authorization);
        carService.delete(id);
    }

    private static CarStatus parseStatus(String status) {
        try {
            return CarStatus.valueOf(status);
        } catch (RuntimeException exception) {
            throw new BusinessException("Invalid car status");
        }
    }

    private List<CarResponse> toCarResponses(List<Car> cars) {
        List<CarResponse> responses = new ArrayList<>();
        for (Car car : cars) {
            responses.add(Mapper.toResponse(car));
        }
        return responses;
    }
}
