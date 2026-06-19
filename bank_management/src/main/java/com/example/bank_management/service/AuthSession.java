package com.example.bank_management.service;

import com.example.bank_management.model.AuthRole;

public record AuthSession(AuthRole role, Long customerId, String name, String email) {
}
