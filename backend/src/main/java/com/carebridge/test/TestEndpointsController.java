package com.carebridge.test;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/test")
public class TestEndpointsController {

    @GetMapping("/patient")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<Map<String, String>> patientOnlyEndpoint() {
        return ResponseEntity.ok(Map.of("message", "Access Granted: Patient Area", "role", "PATIENT"));
    }

    @GetMapping("/provider")
    @PreAuthorize("hasRole('PROVIDER')")
    public ResponseEntity<Map<String, String>> providerOnlyEndpoint() {
        return ResponseEntity.ok(Map.of("message", "Access Granted: Provider Area", "role", "PROVIDER"));
    }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('CLINIC_ADMIN')")
    public ResponseEntity<Map<String, String>> adminOnlyEndpoint() {
        return ResponseEntity.ok(Map.of("message", "Access Granted: Clinic Admin Area", "role", "CLINIC_ADMIN"));
    }

    @GetMapping("/clinic/{clinicId}")
    @PreAuthorize("@tenantSecurity.hasClinicAccess(#clinicId)")
    public ResponseEntity<Map<String, Object>> clinicTenantEndpoint(@PathVariable UUID clinicId) {
        return ResponseEntity.ok(Map.of(
                "message", "Access Granted: Clinic Tenant Isolation Verified",
                "clinicId", clinicId
        ));
    }

    @GetMapping("/patient-record/{patientUserId}")
    @PreAuthorize("@tenantSecurity.hasPatientAccess(#patientUserId)")
    public ResponseEntity<Map<String, Object>> patientRecordAccessEndpoint(@PathVariable UUID patientUserId) {
        return ResponseEntity.ok(Map.of(
                "message", "Access Granted: Patient-Provider Record Access Verified",
                "patientUserId", patientUserId
        ));
    }
}
