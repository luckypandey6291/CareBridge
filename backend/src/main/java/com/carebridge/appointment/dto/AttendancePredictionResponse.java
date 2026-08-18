package com.carebridge.appointment.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AttendancePredictionResponse {
    private UUID appointmentId;
    private Double probability;
    private String riskLevel; // LOW, MEDIUM, HIGH, INSUFFICIENT_DATA
    private List<String> factors;
    private String modelVersion;
    private Boolean isColdStart;
    private String predictedAt;
    private String disclaimer;
}
