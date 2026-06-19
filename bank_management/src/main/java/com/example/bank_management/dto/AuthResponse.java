package com.example.bank_management.dto;

public record AuthResponse(String token, String role, String name, CustomerResponse customer) {
}
