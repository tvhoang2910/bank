package com.example.bank_management.service;

import com.example.bank_management.dto.AuthRequest;
import com.example.bank_management.dto.AuthResponse;
import com.example.bank_management.dto.CustomerResponse;
import com.example.bank_management.dto.CustomerRequest;
import com.example.bank_management.dto.Mapper;
import com.example.bank_management.model.AuthRole;
import com.example.bank_management.model.Customer;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
    private static final String ADMIN_LOGIN_ERROR = "Invalid admin credentials";
    private static final String CUSTOMER_LOGIN_ERROR = "Invalid email or password";
    private static final String AUTHORIZATION_PREFIX = "Bearer ";
    private static final int TOKEN_BYTE_COUNT = 32;

    private final InMemoryDataStore dataStore;
    private final PasswordEncoder passwordEncoder;
    private final String adminEmail;
    private final String adminPassword;
    private final String adminName;
    private final SecureRandom secureRandom = new SecureRandom();
    private final Map<String, AuthSession> sessions = new HashMap<>();

    public AuthService(
            InMemoryDataStore dataStore,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin.email}") String adminEmail,
            @Value("${app.admin.password}") String adminPassword,
            @Value("${app.admin.name}") String adminName) {
        this.dataStore = dataStore;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail.trim().toLowerCase();
        this.adminPassword = adminPassword;
        this.adminName = adminName.trim();
    }

    public AuthResponse register(CustomerRequest request) {
        validateRegistrationRequest(request);

        String customerName = request.name().trim();
        String email = normalizeEmail(request.email());
        String phone = request.phone().trim();
        String passwordHash = passwordEncoder.encode(request.password());

        if (findCustomerByEmail(email) != null) {
            throw new BusinessException("Email already registered");
        }

        Customer customer = new Customer();
        customer.setName(customerName);
        customer.setEmail(email);
        customer.setPhone(phone);
        customer.setPasswordHash(passwordHash);

        Customer saved = dataStore.addCustomer(customer);
        return issueCustomerToken(saved);
    }

    public AuthResponse loginCustomer(AuthRequest request) {
        requireText(request.email(), "Email is required");
        requireText(request.password(), "Password is required");

        String email = normalizeEmail(request.email());
        Customer customer = findCustomerByEmail(email);
        if (customer == null) {
            throw new UnauthorizedException(CUSTOMER_LOGIN_ERROR);
        }

        if (!passwordEncoder.matches(request.password(), customer.getPasswordHash())) {
            throw new UnauthorizedException(CUSTOMER_LOGIN_ERROR);
        }

        return issueCustomerToken(customer);
    }

    public AuthResponse loginAdmin(AuthRequest request) {
        requireText(request.email(), "Email is required");
        requireText(request.password(), "Password is required");

        String email = normalizeEmail(request.email());
        boolean adminEmailMatches = adminEmail.equals(email);
        boolean adminPasswordMatches = adminPassword.equals(request.password());
        if (!adminEmailMatches || !adminPasswordMatches) {
            throw new UnauthorizedException(ADMIN_LOGIN_ERROR);
        }

        AuthSession adminSession = new AuthSession(AuthRole.ADMIN, null, adminName, adminEmail);
        return issueToken(adminSession, null);
    }

    public void logout(String authorizationHeader) {
        String token = extractToken(authorizationHeader);
        if (token != null) {
            sessions.remove(token);
        }
    }

    public void resetSessions() {
        sessions.clear();
    }

    public Customer requireCustomer(String authorizationHeader) {
        AuthSession session = requireSession(authorizationHeader);
        if (session.role() != AuthRole.CUSTOMER || session.customerId() == null) {
            throw new ForbiddenException("Customer access required");
        }

        Customer customer = findCustomerById(session.customerId());
        if (customer == null) {
            throw new UnauthorizedException("Customer must login first");
        }

        return customer;
    }

    public void requireAdmin(String authorizationHeader) {
        AuthSession session = requireSession(authorizationHeader);
        if (session.role() != AuthRole.ADMIN) {
            throw new ForbiddenException("Admin access required");
        }
    }

    public AuthSession requireSession(String authorizationHeader) {
        String token = extractToken(authorizationHeader);
        if (token == null) {
            throw new UnauthorizedException("Login required");
        }
        AuthSession session = sessions.get(token);
        if (session == null) {
            throw new UnauthorizedException("Session expired or invalid");
        }
        return session;
    }

    private AuthResponse issueCustomerToken(Customer customer) {
        AuthSession session = new AuthSession(
                AuthRole.CUSTOMER,
                customer.getId(),
                customer.getName(),
                customer.getEmail());
        return issueToken(session, customer);
    }

    private AuthResponse issueToken(AuthSession session, Customer customer) {
        byte[] bytes = new byte[TOKEN_BYTE_COUNT];
        secureRandom.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        sessions.put(token, session);

        CustomerResponse customerResponse = customer == null ? null : Mapper.toResponse(customer);
        return new AuthResponse(
                token,
                session.role().name(),
                session.name(),
                customerResponse);
    }

    private static String extractToken(String authorizationHeader) {
        if (authorizationHeader == null || authorizationHeader.isBlank()) {
            return null;
        }
        if (!authorizationHeader.startsWith(AUTHORIZATION_PREFIX)) {
            return null;
        }
        return authorizationHeader.substring(AUTHORIZATION_PREFIX.length()).trim();
    }

    private void validateRegistrationRequest(CustomerRequest request) {
        requireText(request.name(), "Customer name is required");
        requireText(request.email(), "Email is required");
        requireText(request.phone(), "Phone is required");
        requireText(request.password(), "Password is required");
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }

    private Customer findCustomerByEmail(String email) {
        for (Customer customer : dataStore.customers()) {
            if (customer.getEmail().equalsIgnoreCase(email)) {
                return customer;
            }
        }
        return null;
    }

    private Customer findCustomerById(Long customerId) {
        for (Customer customer : dataStore.customers()) {
            if (customer.getId().equals(customerId)) {
                return customer;
            }
        }
        return null;
    }

    private static void requireText(String value, String message) {
        if (value == null || value.trim().isBlank()) {
            throw new BusinessException(message);
        }
    }
}
