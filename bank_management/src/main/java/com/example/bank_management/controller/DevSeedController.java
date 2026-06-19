package com.example.bank_management.controller;

import com.example.bank_management.service.DemoDataService;
import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dev/seed")
@ConditionalOnProperty(prefix = "app.seed", name = "reset-endpoint-enabled", havingValue = "true", matchIfMissing = true)
public class DevSeedController {
    private final DemoDataService demoDataService;

    public DevSeedController(DemoDataService demoDataService) {
        this.demoDataService = demoDataService;
    }

    @PostMapping("/reset")
    Map<String, String> reset() {
        demoDataService.resetAndSeed();
        return Map.of("message", "Demo data reset");
    }
}
