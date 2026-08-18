package com.carebridge.appointment.dto;

import lombok.*;

import java.time.OffsetDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AvailableSlotResponse {

    private OffsetDateTime scheduledStart;
    private OffsetDateTime scheduledEnd;
    private String formattedTime;
    private boolean available;
}
