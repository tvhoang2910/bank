package com.example.bank_management.controller;

import com.example.bank_management.dto.DriverRequest;
import com.example.bank_management.dto.DriverResponse;
import com.example.bank_management.dto.Mapper;
import com.example.bank_management.dto.RatingUpdateRequest;
import com.example.bank_management.model.Driver;
import com.example.bank_management.service.AuthService;
import com.example.bank_management.service.DriverService;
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
@RequestMapping("/api/admin/drivers")
public class DriverController {
    private final DriverService driverService;
    private final AuthService authService;

    public DriverController(DriverService driverService, AuthService authService) {
        this.driverService = driverService;
        this.authService = authService;
    }

    @GetMapping
    List<DriverResponse> list(
            @org.springframework.web.bind.annotation.RequestHeader(value = "Authorization", required = false)
            String authorization,
            @RequestParam(defaultValue = "") String search
    ) {
        authService.requireAdmin(authorization);
        return toDriverResponses(driverService.list(search));
    }

    @GetMapping("/{id}")
    DriverResponse get(
            @org.springframework.web.bind.annotation.RequestHeader(value = "Authorization", required = false)
            String authorization,
            @PathVariable Long id
    ) {
        authService.requireAdmin(authorization);
        return Mapper.toResponse(driverService.get(id));
    }

    @PostMapping
    DriverResponse create(
            @org.springframework.web.bind.annotation.RequestHeader(value = "Authorization", required = false)
            String authorization,
            @RequestBody DriverRequest request
    ) {
        authService.requireAdmin(authorization);
        return Mapper.toResponse(driverService.create(request));
    }

    @PutMapping("/{id}")
    DriverResponse update(
            @org.springframework.web.bind.annotation.RequestHeader(value = "Authorization", required = false)
            String authorization,
            @PathVariable Long id,
            @RequestBody DriverRequest request
    ) {
        authService.requireAdmin(authorization);
        return Mapper.toResponse(driverService.update(id, request));
    }

    @PatchMapping("/{id}/rating")
    DriverResponse updateRating(
            @org.springframework.web.bind.annotation.RequestHeader(value = "Authorization", required = false)
            String authorization,
            @PathVariable Long id,
            @RequestBody RatingUpdateRequest request
    ) {
        authService.requireAdmin(authorization);
        return Mapper.toResponse(driverService.updateRating(id, request.ratingPoint()));
    }

    @DeleteMapping("/{id}")
    void delete(
            @org.springframework.web.bind.annotation.RequestHeader(value = "Authorization", required = false)
            String authorization,
            @PathVariable Long id
    ) {
        authService.requireAdmin(authorization);
        driverService.delete(id);
    }

    private List<DriverResponse> toDriverResponses(List<Driver> drivers) {
        List<DriverResponse> responses = new ArrayList<>();
        for (Driver driver : drivers) {
            responses.add(Mapper.toResponse(driver));
        }
        return responses;
    }
}
