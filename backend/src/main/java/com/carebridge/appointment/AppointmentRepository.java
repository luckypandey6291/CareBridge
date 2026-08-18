package com.carebridge.appointment;

import com.carebridge.clinic.Clinic;
import com.carebridge.user.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, UUID> {

    // Patient Queries
    Page<Appointment> findByPatientOrderByScheduledStartDesc(User patient, Pageable pageable);
    List<Appointment> findByPatientAndStatusInOrderByScheduledStartAsc(User patient, List<AppointmentStatus> statuses);
    List<Appointment> findByPatientAndStatusOrderByScheduledStartDesc(User patient, AppointmentStatus status);
    List<Appointment> findByPatientAndFollowUpRequiredTrueOrderByFollowUpDueDateAsc(User patient);

    // Provider Queries
    List<Appointment> findByProviderAndScheduledStartBetweenOrderByScheduledStartAsc(
            User provider, OffsetDateTime start, OffsetDateTime end);

    List<Appointment> findByProviderAndClinicAndStatusInOrderByCheckedInAtAsc(
            User provider, Clinic clinic, List<AppointmentStatus> statuses);

    // Clinic Admin & Follow-Up Queries
    Page<Appointment> findByClinicOrderByScheduledStartDesc(Clinic clinic, Pageable pageable);
    
    List<Appointment> findByClinicAndScheduledStartBetweenOrderByScheduledStartAsc(
            Clinic clinic, OffsetDateTime start, OffsetDateTime end);

    List<Appointment> findByClinicAndFollowUpRequiredTrueOrderByFollowUpDueDateAsc(Clinic clinic);
    List<Appointment> findByProviderAndFollowUpRequiredTrueOrderByFollowUpDueDateAsc(User provider);

    // Child Follow-up appointment lookup via parent_appointment_id
    Optional<Appointment> findFirstByParentAppointmentAndStatusNotIn(
            Appointment parentAppointment, List<AppointmentStatus> excludedStatuses);

    // Overlapping Time Conflict Detection Query: [scheduledStart < end AND scheduledEnd > start]
    @Query("""
        SELECT COUNT(a) > 0 FROM Appointment a
        WHERE a.provider = :provider
          AND a.clinic = :clinic
          AND a.status NOT IN (com.carebridge.appointment.AppointmentStatus.CANCELLED, com.carebridge.appointment.AppointmentStatus.NO_SHOW)
          AND a.scheduledStart < :end
          AND a.scheduledEnd > :start
    """)
    boolean existsOverlappingAppointment(
            @Param("provider") User provider,
            @Param("clinic") Clinic clinic,
            @Param("start") OffsetDateTime start,
            @Param("end") OffsetDateTime end);

    // Metrics Counting Queries
    long countByClinicAndStatus(Clinic clinic, AppointmentStatus status);
    long countByClinic(Clinic clinic);

    // Attendance Intelligence Historical Queries
    long countByPatientAndScheduledStartBefore(User patient, OffsetDateTime cutoff);
    long countByPatientAndStatusAndScheduledStartBefore(User patient, AppointmentStatus status, OffsetDateTime cutoff);
}
