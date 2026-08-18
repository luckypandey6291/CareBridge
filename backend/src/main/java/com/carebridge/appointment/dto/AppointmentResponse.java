package com.carebridge.appointment.dto;

import com.carebridge.appointment.Appointment;
import com.carebridge.appointment.AppointmentStatus;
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
public class AppointmentResponse {

    private UUID id;
    private UUID clinicId;
    private String clinicName;
    private String clinicSlug;

    private UUID patientUserId;
    private String patientEmail;

    private UUID providerUserId;
    private String providerEmail;

    private OffsetDateTime scheduledStart;
    private OffsetDateTime scheduledEnd;
    private AppointmentStatus status;

    private String reason;
    private String notes;

    private OffsetDateTime checkedInAt;
    private OffsetDateTime startedAt;
    private OffsetDateTime completedAt;

    private UUID parentAppointmentId;

    // Follow-up tracking fields
    private Boolean followUpRequired;
    private LocalDate followUpDueDate;
    private String followUpNote;
    private FollowUpStatus followUpStatus;

    private OffsetDateTime createdAt;

    public static AppointmentResponse fromEntity(Appointment apt) {
        return fromEntity(apt, null);
    }

    public static AppointmentResponse fromEntity(Appointment apt, FollowUpStatus derivedFollowUpStatus) {
        return AppointmentResponse.builder()
                .id(apt.getId())
                .clinicId(apt.getClinic().getId())
                .clinicName(apt.getClinic().getName())
                .clinicSlug(apt.getClinic().getSlug())
                .patientUserId(apt.getPatient().getId())
                .patientEmail(apt.getPatient().getEmail())
                .providerUserId(apt.getProvider().getId())
                .providerEmail(apt.getProvider().getEmail())
                .scheduledStart(apt.getScheduledStart())
                .scheduledEnd(apt.getScheduledEnd())
                .status(apt.getStatus())
                .reason(apt.getReason())
                .notes(apt.getNotes())
                .checkedInAt(apt.getCheckedInAt())
                .startedAt(apt.getStartedAt())
                .completedAt(apt.getCompletedAt())
                .parentAppointmentId(apt.getParentAppointment() != null ? apt.getParentAppointment().getId() : null)
                .followUpRequired(apt.getFollowUpRequired() != null ? apt.getFollowUpRequired() : false)
                .followUpDueDate(apt.getFollowUpDueDate())
                .followUpNote(apt.getFollowUpNote())
                .followUpStatus(derivedFollowUpStatus != null ? derivedFollowUpStatus : (Boolean.TRUE.equals(apt.getFollowUpRequired()) ? FollowUpStatus.PENDING : FollowUpStatus.NOT_REQUIRED))
                .createdAt(apt.getCreatedAt())
                .build();
    }
}
