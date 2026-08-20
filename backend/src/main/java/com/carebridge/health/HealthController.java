package com.carebridge.health;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestTemplate;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    private final DataSource dataSource;
    private final RestTemplate restTemplate;

    @Value("${carebridge.ai-service.url}")
    private String aiServiceUrl;

    public HealthController(DataSource dataSource, RestTemplate restTemplate) {
        this.dataSource = dataSource;
        this.restTemplate = restTemplate;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> checkHealth() {
        Map<String, Object> response = new HashMap<>();
        response.put("service", "CareBridge Backend (Spring Boot 3 / Java 21)");
        response.put("timestamp", System.currentTimeMillis());

        // Check PostgreSQL Connection
        String dbStatus = checkDatabaseHealth();
        response.put("database", dbStatus);

        // Check FastAPI AI Microservice Connection
        String aiStatus = checkAiServiceHealth();
        response.put("aiService", aiStatus);

        boolean isHealthy = "UP".equals(dbStatus) && "UP".equals(aiStatus);
        response.put("status", isHealthy ? "UP" : "DOWN");

        return ResponseEntity.ok(response);
    }

    private String checkDatabaseHealth() {
        try (Connection connection = dataSource.getConnection()) {
            return connection.isValid(2) ? "UP" : "DOWN";
        } catch (Exception e) {
            return "DOWN";
        }
    }

    private String checkAiServiceHealth() {
        try {
            String baseUrl = (aiServiceUrl != null) ? aiServiceUrl.trim() : "http://localhost:8000";
            if (baseUrl.endsWith("/")) {
                baseUrl = baseUrl.substring(0, baseUrl.length() - 1);
            }
            String targetUrl = baseUrl + "/health";
            ResponseEntity<Map> aiResponse = restTemplate.getForEntity(targetUrl, Map.class);
            if (aiResponse.getStatusCode().is2xxSuccessful() && aiResponse.getBody() != null) {
                return "UP";
            }
            return "DOWN";
        } catch (Exception e) {
            return "DOWN";
        }
    }
}
