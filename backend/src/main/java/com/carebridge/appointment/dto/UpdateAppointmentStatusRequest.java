package com.carebridge.appointment.dto;

import com.carebridge.appointment.AppointmentStatus;
import lombok.*;

import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateAppointmentStatusRequest {

    private AppointmentStatus status;
    private String notes;

    // Follow-up Tracking Fields
    private Boolean followUpRequired;
    private LocalDate followUpDueDate;
    private Integer followUpDays; // Optional convenience field (7, 14, 30 days)
    private String followUpNote;
}
