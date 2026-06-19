package com.example.bank_management.config;

import com.example.bank_management.service.DemoDataService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SeedDataConfig {
    @Bean
    @ConditionalOnProperty(prefix = "app.seed", name = "enabled", havingValue = "true", matchIfMissing = true)
    CommandLineRunner seedDataRunner(
            DemoDataService demoDataService,
            org.springframework.core.env.Environment environment
    ) {
        return args -> {
            boolean resetOnStartup = environment.getProperty("app.seed.reset-on-startup", Boolean.class, false);
            if (resetOnStartup) {
                demoDataService.resetAndSeed();
            } else {
                demoDataService.seedIfNeeded();
            }
        };
    }
}
