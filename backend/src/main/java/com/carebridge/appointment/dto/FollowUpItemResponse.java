package com.carebridge.appointment.dto;

import com.carebridge.appointment.FollowUpStatus;
import lombok.*;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FollowUpItemResponse {

    private UUID appointmentId;
    private UUID patientUserId;
    private String patientName;
    private String patientEmail;

    private UUID providerUserId;
    private String providerEmail;

    private UUID clinicId;
    private String clinicName;

    private OffsetDateTime completedAt;

    private Boolean followUpRequired;
    private LocalDate followUpDueDate;
    private String followUpNote;
    private FollowUpStatus followUpStatus;

    private UUID qualifyingAppointmentId;
    private OffsetDateTime qualifyingScheduledStart;
}
