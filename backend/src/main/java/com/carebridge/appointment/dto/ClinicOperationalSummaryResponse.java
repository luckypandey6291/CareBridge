package com.carebridge.appointment.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ClinicOperationalSummaryResponse {
    private String date;
    private long totalAppointments;
    private long waiting;
    private long inProgress;
    private long completed;
    private long cancelled;
    private long noShow;
    private long pendingFollowUpsCount;
    private long dueSoonFollowUpsCount;
    private long overdueFollowUpsCount;
    private long attendanceAttentionCount;
}
