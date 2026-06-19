package com.example.bank_management.dto;

import com.example.bank_management.model.CarStatus;

public record CarResponse(Long id, String type, String licenseNumber, int seats, String description, CarStatus status) {
}
