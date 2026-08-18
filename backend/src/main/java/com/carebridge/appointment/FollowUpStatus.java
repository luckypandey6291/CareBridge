package com.carebridge.appointment;

/**
 * Derived operational status for provider-documented follow-up care tracking.
 * 
 * Rules:
 * - NOT_REQUIRED: followUpRequired == false
 * - SCHEDULED: followUpRequired == true AND qualifying future appointment exists linked via parent_appointment_id
 * - DUE: followUpRequired == true AND no qualifying future appointment AND followUpDueDate == today
 * - OVERDUE: followUpRequired == true AND no qualifying future appointment AND followUpDueDate < today
 * - PENDING: followUpRequired == true AND no qualifying future appointment AND followUpDueDate > today
 */
public enum FollowUpStatus {
    NOT_REQUIRED,
    PENDING,
    DUE,
    OVERDUE,
    SCHEDULED
}
