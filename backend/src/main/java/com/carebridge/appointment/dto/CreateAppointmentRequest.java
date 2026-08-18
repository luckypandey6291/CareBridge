package com.carebridge.appointment.dto;

import lombok.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateAppointmentRequest {

    private UUID clinicId;
    private UUID patientUserId; // Mandatory if requested by Admin/Provider; derived if requested by Patient
    private UUID providerUserId;
    private OffsetDateTime scheduledStart;
    private OffsetDateTime scheduledEnd;
    private String reason;
    private String notes;
    private UUID parentAppointmentId;
}
