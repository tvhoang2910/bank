package com.example.bank_management.controller;

import com.example.bank_management.dto.AuthRequest;
import com.example.bank_management.dto.AuthResponse;
import com.example.bank_management.dto.CustomerRequest;
import com.example.bank_management.service.AuthService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/customer/register")
    AuthResponse register(@RequestBody CustomerRequest request) {
        return authService.register(request);
    }

    @PostMapping("/register")
    AuthResponse legacyRegister(@RequestBody CustomerRequest request) {
        return authService.register(request);
    }

    @PostMapping("/customer/login")
    AuthResponse customerLogin(@RequestBody AuthRequest request) {
        return authService.loginCustomer(request);
    }

    @PostMapping("/login")
    AuthResponse legacyCustomerLogin(@RequestBody AuthRequest request) {
        return authService.loginCustomer(request);
    }

    @PostMapping("/admin/login")
    AuthResponse adminLogin(@RequestBody AuthRequest request) {
        return authService.loginAdmin(request);
    }

    @PostMapping("/logout")
    void logout(@RequestHeader(value = "Authorization", required = false) String authorization) {
        authService.logout(authorization);
    }
}
