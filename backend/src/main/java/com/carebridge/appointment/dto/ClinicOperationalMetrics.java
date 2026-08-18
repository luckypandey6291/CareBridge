package com.carebridge.appointment.dto;

import lombok.*;

import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClinicOperationalMetrics {

    private UUID clinicId;
    private String clinicName;
    private long totalAppointments;
    private long scheduledCount;
    private long checkedInCount;
    private long inQueueCount;
    private long inProgressCount;
    private long completedCount;
    private long cancelledCount;
    private long noShowCount;
}
