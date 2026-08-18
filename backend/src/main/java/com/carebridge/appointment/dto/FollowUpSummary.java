package com.carebridge.appointment.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FollowUpSummary {

    private long pendingCount;
    private long dueCount;
    private long dueSoonCount; // Follow-up required, no qualifying appt, due date in future within next 7 calendar days
    private long overdueCount;
    private long scheduledCount;
    private long totalFollowUpRequiredCount;
}
