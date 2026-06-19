package com.example.bank_management.service;

import com.example.bank_management.dto.CustomerRequest;
import com.example.bank_management.model.Customer;
import java.util.ArrayList;
import java.util.List;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class CustomerService {
    private final InMemoryDataStore dataStore;
    private final PasswordEncoder passwordEncoder;

    public CustomerService(InMemoryDataStore dataStore, PasswordEncoder passwordEncoder) {
        this.dataStore = dataStore;
        this.passwordEncoder = passwordEncoder;
    }

    public List<Customer> list(String search) {
        String keyword = normalize(search);
        List<Customer> results = new ArrayList<>();
        for (Customer customer : dataStore.customers()) {
            if (matchesSearch(customer, keyword)) {
                results.add(customer);
            }
        }
        return results;
    }

    public Customer get(Long id) {
        for (Customer customer : dataStore.customers()) {
            if (sameId(customer.getId(), id)) {
                return customer;
            }
        }
        throw new NotFoundException("Customer not found");
    }

    public Customer create(CustomerRequest request) {
        Customer customer = new Customer();
        apply(customer, request, true);
        ensureUniqueEmail(customer.getEmail(), null);
        return dataStore.addCustomer(customer);
    }

    public Customer update(Long id, CustomerRequest request) {
        Customer customer = get(id);
        apply(customer, request, false);
        ensureUniqueEmail(customer.getEmail(), id);
        return customer;
    }

    public void delete(Long id) {
        dataStore.removeCustomer(get(id));
    }

    private void apply(Customer customer, CustomerRequest request, boolean passwordRequired) {
        requireText(request.name(), "Customer name is required");
        requireText(request.email(), "Customer email is required");
        requireText(request.phone(), "Customer phone is required");
        if (passwordRequired) {
            requireText(request.password(), "Customer password is required");
        }

        customer.setName(request.name().trim());
        customer.setEmail(request.email().trim().toLowerCase());
        customer.setPhone(request.phone().trim());
        if (request.password() != null && !request.password().isBlank()) {
            customer.setPasswordHash(passwordEncoder.encode(request.password()));
        }
    }

    private boolean matchesSearch(Customer customer, String keyword) {
        if (keyword.isBlank()) {
            return true;
        }
        return contains(customer.getName(), keyword)
                || contains(customer.getEmail(), keyword)
                || contains(customer.getPhone(), keyword);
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

    private void ensureUniqueEmail(String email, Long currentId) {
        String normalized = email.trim().toLowerCase();
        for (Customer existing : dataStore.customers()) {
            if (sameId(existing.getId(), currentId)) {
                continue;
            }
            if (existing.getEmail() == null) {
                continue;
            }
            String existingEmail = existing.getEmail().trim().toLowerCase();
            if (existingEmail.equals(normalized)) {
                throw new BusinessException("Customer email already exists");
            }
        }
    }
}
