package com.example.bank_management.dto;

import com.example.bank_management.model.BookingStatus;
import java.time.LocalDateTime;

public record BookingResponse(
        Long id,
        CustomerResponse customer,
        CarResponse car,
        DriverResponse driver,
        String description,
        BookingStatus status,
        LocalDateTime createdAt
) {
}
