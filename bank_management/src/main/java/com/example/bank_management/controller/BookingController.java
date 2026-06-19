package com.example.bank_management.controller;

import com.example.bank_management.dto.BookingRequest;
import com.example.bank_management.dto.BookingResponse;
import com.example.bank_management.dto.Mapper;
import com.example.bank_management.dto.StatusUpdateRequest;
import com.example.bank_management.model.Booking;
import com.example.bank_management.model.BookingStatus;
import com.example.bank_management.model.Customer;
import com.example.bank_management.service.AuthService;
import com.example.bank_management.service.BookingService;
import com.example.bank_management.service.BusinessException;
import java.util.ArrayList;
import java.util.List;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class BookingController {
    private final BookingService bookingService;
    private final AuthService authService;

    public BookingController(BookingService bookingService, AuthService authService) {
        this.bookingService = bookingService;
        this.authService = authService;
    }

    @GetMapping("/admin/bookings")
    List<BookingResponse> list(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestParam(defaultValue = "") String search) {
        authService.requireAdmin(authorization);
        return toBookingResponses(bookingService.list(search));
    }

    @GetMapping("/admin/bookings/{id}")
    BookingResponse get(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable Long id) {
        authService.requireAdmin(authorization);
        return Mapper.toResponse(bookingService.get(id));
    }

    @PatchMapping("/admin/bookings/{id}/status")
    BookingResponse updateStatus(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable Long id,
            @RequestBody StatusUpdateRequest request) {
        authService.requireAdmin(authorization);
        return Mapper.toResponse(bookingService.updateStatus(id, parseStatus(request.status())));
    }

    @DeleteMapping("/admin/bookings/{id}")
    void delete(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable Long id) {
        authService.requireAdmin(authorization);
        bookingService.delete(id);
    }

    @PostMapping("/bookings")
    BookingResponse create(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody(required = false) BookingRequest request) {
        Customer customer = authService.requireCustomer(authorization);
        return Mapper.toResponse(bookingService.create(customer, request));
    }

    @GetMapping("/bookings/my")
    List<BookingResponse> mine(@RequestHeader(value = "Authorization", required = false) String authorization) {
        Customer customer = authService.requireCustomer(authorization);
        return toBookingResponses(bookingService.listMine(customer));
    }

    @PatchMapping("/bookings/{id}/cancel")
    BookingResponse cancel(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable Long id) {
        Customer customer = authService.requireCustomer(authorization);
        return Mapper.toResponse(bookingService.cancel(customer, id));
    }

    private static BookingStatus parseStatus(String status) {
        try {
            return BookingStatus.valueOf(status);
        } catch (RuntimeException exception) {
            throw new BusinessException("Invalid booking status");
        }
    }

    private List<BookingResponse> toBookingResponses(List<Booking> bookings) {
        List<BookingResponse> responses = new ArrayList<>();
        for (Booking booking : bookings) {
            responses.add(Mapper.toResponse(booking));
        }
        return responses;
    }
}
