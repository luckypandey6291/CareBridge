package com.carebridge.appointment;

public enum AppointmentStatus {
    SCHEDULED,
    CHECKED_IN,
    IN_QUEUE,
    IN_PROGRESS,
    COMPLETED,
    CANCELLED,
    NO_SHOW;

    public boolean canTransitionTo(AppointmentStatus target) {
        if (this == target) return true;

        return switch (this) {
            case SCHEDULED -> target == CHECKED_IN || target == IN_QUEUE || target == CANCELLED || target == NO_SHOW;
            case CHECKED_IN -> target == IN_QUEUE || target == IN_PROGRESS || target == CANCELLED;
            case IN_QUEUE -> target == IN_PROGRESS || target == CANCELLED;
            case IN_PROGRESS -> target == COMPLETED || target == CANCELLED;
            case COMPLETED, CANCELLED, NO_SHOW -> false; // Terminal states
        };
    }
}
