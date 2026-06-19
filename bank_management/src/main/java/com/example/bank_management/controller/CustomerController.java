package com.example.bank_management.controller;

import com.example.bank_management.dto.CustomerRequest;
import com.example.bank_management.dto.CustomerResponse;
import com.example.bank_management.dto.Mapper;
import com.example.bank_management.model.Customer;
import com.example.bank_management.service.AuthService;
import com.example.bank_management.service.CustomerService;
import java.util.ArrayList;
import java.util.List;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/customers")
public class CustomerController {
    private final CustomerService customerService;
    private final AuthService authService;

    public CustomerController(CustomerService customerService, AuthService authService) {
        this.customerService = customerService;
        this.authService = authService;
    }

    @GetMapping
    List<CustomerResponse> list(
            @org.springframework.web.bind.annotation.RequestHeader(value = "Authorization", required = false)
            String authorization,
            @RequestParam(defaultValue = "") String search
    ) {
        authService.requireAdmin(authorization);
        return toCustomerResponses(customerService.list(search));
    }

    @GetMapping("/{id}")
    CustomerResponse get(
            @org.springframework.web.bind.annotation.RequestHeader(value = "Authorization", required = false)
            String authorization,
            @PathVariable Long id
    ) {
        authService.requireAdmin(authorization);
        return Mapper.toResponse(customerService.get(id));
    }

    @PostMapping
    CustomerResponse create(
            @org.springframework.web.bind.annotation.RequestHeader(value = "Authorization", required = false)
            String authorization,
            @RequestBody CustomerRequest request
    ) {
        authService.requireAdmin(authorization);
        return Mapper.toResponse(customerService.create(request));
    }

    @PutMapping("/{id}")
    CustomerResponse update(
            @org.springframework.web.bind.annotation.RequestHeader(value = "Authorization", required = false)
            String authorization,
            @PathVariable Long id,
            @RequestBody CustomerRequest request
    ) {
        authService.requireAdmin(authorization);
        return Mapper.toResponse(customerService.update(id, request));
    }

    @DeleteMapping("/{id}")
    void delete(
            @org.springframework.web.bind.annotation.RequestHeader(value = "Authorization", required = false)
            String authorization,
            @PathVariable Long id
    ) {
        authService.requireAdmin(authorization);
        customerService.delete(id);
    }

    private List<CustomerResponse> toCustomerResponses(List<Customer> customers) {
        List<CustomerResponse> responses = new ArrayList<>();
        for (Customer customer : customers) {
            responses.add(Mapper.toResponse(customer));
        }
        return responses;
    }
}
