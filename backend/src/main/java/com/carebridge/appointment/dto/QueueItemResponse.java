package com.carebridge.appointment.dto;

import com.carebridge.appointment.Appointment;
import com.carebridge.appointment.AppointmentStatus;
import lombok.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QueueItemResponse {

    private UUID appointmentId;
    private UUID patientUserId;
    private String patientEmail;
    private String patientName;
    private OffsetDateTime scheduledStart;
    private OffsetDateTime checkedInAt;
    private AppointmentStatus status;
    private String reason;
    private int queuePosition;

    public static QueueItemResponse fromEntity(Appointment apt, int position) {
        String name = apt.getPatient().getEmail().split("@")[0];
        return QueueItemResponse.builder()
                .appointmentId(apt.getId())
                .patientUserId(apt.getPatient().getId())
                .patientEmail(apt.getPatient().getEmail())
                .patientName(name)
                .scheduledStart(apt.getScheduledStart())
                .checkedInAt(apt.getCheckedInAt())
                .status(apt.getStatus())
                .reason(apt.getReason())
                .queuePosition(position)
                .build();
    }
}
