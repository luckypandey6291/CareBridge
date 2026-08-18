package com.carebridge.appointment.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProviderActivityResponse {
    private UUID providerUserId;
    private String providerName;
    private String providerEmail;
    private long todayAppointments;
    private long completed;
    private long waiting;
    private long inProgress;
}
