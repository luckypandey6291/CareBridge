package com.carebridge.publicapi;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/public")
public class DemoLocationController {

    @GetMapping("/demo-locations")
    public ResponseEntity<List<Map<String, Object>>> getDemoLocations() {
        List<Map<String, Object>> locations = List.of(
                Map.of(
                        "id", "demo-loc-1",
                        "name", "CareBridge Demo Clinic – Salt Lake",
                        "city", "Salt Lake, Kolkata, West Bengal",
                        "latitude", 22.5867,
                        "longitude", 88.4171,
                        "status", "Demo Healthcare Partner",
                        "description", "Demo Healthcare Partner (Hackathon MVP)"
                ),
                Map.of(
                        "id", "demo-loc-2",
                        "name", "CareBridge Demo Clinic – New Town",
                        "city", "New Town, Kolkata, West Bengal",
                        "latitude", 22.5898,
                        "longitude", 88.4726,
                        "status", "Demo Healthcare Partner",
                        "description", "Demo Healthcare Partner (Hackathon MVP)"
                ),
                Map.of(
                        "id", "demo-loc-3",
                        "name", "CareBridge Demo Clinic – Howrah",
                        "city", "Howrah, West Bengal",
                        "latitude", 22.5958,
                        "longitude", 88.2636,
                        "status", "Demo Healthcare Partner",
                        "description", "Demo Healthcare Partner (Hackathon MVP)"
                )
        );

        return ResponseEntity.ok(locations);
    }
}
