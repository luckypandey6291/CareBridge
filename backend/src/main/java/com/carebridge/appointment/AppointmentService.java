package com.carebridge.appointment;

import com.carebridge.appointment.dto.*;
import com.carebridge.clinic.Clinic;
import com.carebridge.clinic.ClinicMemberRepository;
import com.carebridge.clinic.ClinicMemberStatus;
import com.carebridge.clinic.ClinicRepository;
import com.carebridge.notification.service.NotificationService;
import com.carebridge.security.TenantSecurityService;
import com.carebridge.user.User;
import com.carebridge.user.UserRepository;
import com.carebridge.user.UserRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final ClinicRepository clinicRepository;
    private final ClinicMemberRepository clinicMemberRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final TenantSecurityService tenantSecurityService;
    private final com.carebridge.insurance.AIServiceClient aiServiceClient;

    public AppointmentService(AppointmentRepository appointmentRepository,
                               ClinicRepository clinicRepository,
                               ClinicMemberRepository clinicMemberRepository,
                               UserRepository userRepository,
                               NotificationService notificationService,
                               TenantSecurityService tenantSecurityService,
                               com.carebridge.insurance.AIServiceClient aiServiceClient) {
        this.appointmentRepository = appointmentRepository;
        this.clinicRepository = clinicRepository;
        this.clinicMemberRepository = clinicMemberRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.tenantSecurityService = tenantSecurityService;
        this.aiServiceClient = aiServiceClient;
    }

    @Transactional
    public AppointmentResponse createAppointment(User currentUser, CreateAppointmentRequest req) {
        // 1. Validate Time Constraints
        if (req.getScheduledStart() == null || req.getScheduledEnd() == null) {
            throw new IllegalArgumentException("Scheduled start and end timestamps are required");
        }
        if (!req.getScheduledStart().isBefore(req.getScheduledEnd())) {
            throw new IllegalArgumentException("Scheduled start time must be before end time");
        }

        // 2. Validate Clinic Exists
        Clinic clinic = clinicRepository.findById(req.getClinicId())
                .orElseThrow(() -> new IllegalArgumentException("Clinic not found: " + req.getClinicId()));

        // 3. Authorization & Tenant Isolation Check
        if (currentUser.getRole() == UserRole.CLINIC_ADMIN || currentUser.getRole() == UserRole.PROVIDER) {
            if (!tenantSecurityService.hasClinicAccess(clinic.getId())) {
                throw new SecurityException("Access Denied: You do not have permission to manage appointments for clinic " + clinic.getSlug());
            }
        }

        // 4. Resolve Patient
        User patient;
        if (currentUser.getRole() == UserRole.PATIENT) {
            patient = currentUser;
        } else {
            if (req.getPatientUserId() == null) {
                throw new IllegalArgumentException("Patient User ID is required when booking as Admin/Provider");
            }
            patient = userRepository.findById(req.getPatientUserId())
                    .orElseThrow(() -> new IllegalArgumentException("Patient user not found: " + req.getPatientUserId()));
        }

        // 5. Resolve Provider & Validate Clinic Membership
        User provider = userRepository.findById(req.getProviderUserId())
                .orElseThrow(() -> new IllegalArgumentException("Provider user not found: " + req.getProviderUserId()));

        boolean isProviderInClinic = clinicMemberRepository.existsByClinicIdAndUserIdAndStatus(
                clinic.getId(), provider.getId(), ClinicMemberStatus.ACTIVE);
        if (!isProviderInClinic) {
            throw new IllegalArgumentException("Selected provider " + provider.getEmail() + " is not an active member of clinic " + clinic.getName());
        }

        // 6. Overlapping Time Conflict Check (HTTP 409)
        boolean hasConflict = appointmentRepository.existsOverlappingAppointment(
                provider, clinic, req.getScheduledStart(), req.getScheduledEnd());
        if (hasConflict) {
            throw new IllegalStateException("Appointment Conflict: Provider " + provider.getEmail() + " has an overlapping appointment during the requested time window.");
        }

        // 7. Resolve Parent Appointment & Enforce Security Guardrail #1
        Appointment parent = null;
        if (req.getParentAppointmentId() != null) {
            parent = appointmentRepository.findById(req.getParentAppointmentId())
                    .orElseThrow(() -> new IllegalArgumentException("Parent appointment not found: " + req.getParentAppointmentId()));

            // Guardrail 1.1: Parent appointment must belong to the patient
            if (!parent.getPatient().getId().equals(patient.getId())) {
                throw new SecurityException("Access Denied: Parent appointment does not belong to the selected patient.");
            }
            // Guardrail 1.2: Parent appointment must belong to the same clinic
            if (!parent.getClinic().getId().equals(clinic.getId())) {
                throw new IllegalArgumentException("Parent appointment belongs to a different clinic.");
            }
            // Guardrail 1.3: Follow-up must be marked as required on parent appointment
            if (!Boolean.TRUE.equals(parent.getFollowUpRequired())) {
                throw new IllegalStateException("Parent appointment does not require follow-up.");
            }
            // Guardrail 1.4: Authenticated user access check to parent appointment
            validateAccessToAppointment(currentUser, parent);
        }

        // 8. Build & Save Appointment
        Appointment appointment = Appointment.builder()
                .clinic(clinic)
                .patient(patient)
                .provider(provider)
                .scheduledStart(req.getScheduledStart())
                .scheduledEnd(req.getScheduledEnd())
                .status(AppointmentStatus.SCHEDULED)
                .reason(req.getReason() != null && !req.getReason().isBlank() ? req.getReason().trim() : "General Consultation")
                .notes(req.getNotes())
                .parentAppointment(parent)
                .build();

        Appointment saved = appointmentRepository.save(appointment);

        // 9. Trigger Confirmation Notifications (Guardrail #13 - Reuse existing FCM)
        DateTimeFormatter timeFormatter = DateTimeFormatter.ofPattern("MMM dd, yyyy 'at' hh:mm a")
                .withZone(ZoneId.of("Asia/Kolkata"));
        String formattedStart = timeFormatter.format(saved.getScheduledStart());

        // Notify Patient
        notificationService.createNotification(
                patient,
                "APPOINTMENT_SCHEDULED",
                "Appointment Confirmed",
                "Your appointment for " + saved.getReason() + " at " + clinic.getName() + " is scheduled for " + formattedStart + "."
        );

        // Notify Provider
        notificationService.createNotification(
                provider,
                "APPOINTMENT_ASSIGNED",
                "New Patient Appointment",
                "New appointment scheduled: " + patient.getEmail() + " for " + saved.getReason() + " on " + formattedStart + "."
        );

        return AppointmentResponse.fromEntity(saved, deriveFollowUpStatus(saved));
    }

    @Transactional(readOnly = true)
    public AppointmentResponse getAppointment(User currentUser, UUID appointmentId) {
        Appointment apt = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new IllegalArgumentException("Appointment not found: " + appointmentId));

        validateAccessToAppointment(currentUser, apt);
        return AppointmentResponse.fromEntity(apt, deriveFollowUpStatus(apt));
    }

    @Transactional(readOnly = true)
    public Page<AppointmentResponse> getPatientAppointments(User patient, Pageable pageable) {
        return appointmentRepository.findByPatientOrderByScheduledStartDesc(patient, pageable)
                .map(apt -> AppointmentResponse.fromEntity(apt, deriveFollowUpStatus(apt)));
    }

    @Transactional(readOnly = true)
    public List<AppointmentResponse> getPatientActiveAppointments(User patient) {
        List<AppointmentStatus> activeStatuses = List.of(
                AppointmentStatus.SCHEDULED,
                AppointmentStatus.CHECKED_IN,
                AppointmentStatus.IN_QUEUE,
                AppointmentStatus.IN_PROGRESS
        );
        return appointmentRepository.findByPatientAndStatusInOrderByScheduledStartAsc(patient, activeStatuses)
                .stream().map(apt -> AppointmentResponse.fromEntity(apt, deriveFollowUpStatus(apt))).toList();
    }

    // Guardrail #10: Patient History Endpoint (Derived strictly from authenticated patient)
    @Transactional(readOnly = true)
    public List<AppointmentResponse> getPatientVisitHistory(User patient) {
        return appointmentRepository.findByPatientAndStatusOrderByScheduledStartDesc(patient, AppointmentStatus.COMPLETED)
                .stream()
                .map(apt -> AppointmentResponse.fromEntity(apt, deriveFollowUpStatus(apt)))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AppointmentResponse> getProviderTodayAppointments(User provider, UUID clinicId) {
        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new IllegalArgumentException("Clinic not found"));

        if (!tenantSecurityService.hasClinicAccess(clinicId)) {
            throw new SecurityException("Access Denied: You are not a member of clinic " + clinic.getSlug());
        }

        ZoneId zone = ZoneId.of("Asia/Kolkata");
        OffsetDateTime startOfDay = OffsetDateTime.now(zone).toLocalDate().atStartOfDay(zone).toOffsetDateTime();
        OffsetDateTime endOfDay = startOfDay.plusDays(1).minusNanos(1);

        return appointmentRepository.findByProviderAndScheduledStartBetweenOrderByScheduledStartAsc(provider, startOfDay, endOfDay)
                .stream().map(apt -> AppointmentResponse.fromEntity(apt, deriveFollowUpStatus(apt))).toList();
    }

    @Transactional(readOnly = true)
    public List<QueueItemResponse> getProviderQueue(User provider, UUID clinicId) {
        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new IllegalArgumentException("Clinic not found"));

        if (!tenantSecurityService.hasClinicAccess(clinicId)) {
            throw new SecurityException("Access Denied: You are not a member of clinic " + clinic.getSlug());
        }

        List<AppointmentStatus> queueStatuses = List.of(
                AppointmentStatus.CHECKED_IN,
                AppointmentStatus.IN_QUEUE,
                AppointmentStatus.IN_PROGRESS
        );

        List<Appointment> queue = appointmentRepository.findByProviderAndClinicAndStatusInOrderByCheckedInAtAsc(provider, clinic, queueStatuses);
        List<QueueItemResponse> items = new ArrayList<>();
        int pos = 1;
        for (Appointment apt : queue) {
            items.add(QueueItemResponse.fromEntity(apt, pos++));
        }
        return items;
    }

    @Transactional(readOnly = true)
    public Page<AppointmentResponse> getClinicAppointments(User currentUser, UUID clinicId, Pageable pageable) {
        if (!tenantSecurityService.hasClinicAccess(clinicId)) {
            throw new SecurityException("Access Denied: You are not an authorized member of this clinic");
        }
        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new IllegalArgumentException("Clinic not found"));

        return appointmentRepository.findByClinicOrderByScheduledStartDesc(clinic, pageable)
                .map(apt -> AppointmentResponse.fromEntity(apt, deriveFollowUpStatus(apt)));
    }

    @Transactional(readOnly = true)
    public ClinicOperationalMetrics getClinicMetrics(User currentUser, UUID clinicId) {
        if (!tenantSecurityService.hasClinicAccess(clinicId)) {
            throw new SecurityException("Access Denied: You are not authorized to view metrics for this clinic");
        }
        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new IllegalArgumentException("Clinic not found"));

        return ClinicOperationalMetrics.builder()
                .clinicId(clinic.getId())
                .clinicName(clinic.getName())
                .totalAppointments(appointmentRepository.countByClinic(clinic))
                .scheduledCount(appointmentRepository.countByClinicAndStatus(clinic, AppointmentStatus.SCHEDULED))
                .checkedInCount(appointmentRepository.countByClinicAndStatus(clinic, AppointmentStatus.CHECKED_IN))
                .inQueueCount(appointmentRepository.countByClinicAndStatus(clinic, AppointmentStatus.IN_QUEUE))
                .inProgressCount(appointmentRepository.countByClinicAndStatus(clinic, AppointmentStatus.IN_PROGRESS))
                .completedCount(appointmentRepository.countByClinicAndStatus(clinic, AppointmentStatus.COMPLETED))
                .cancelledCount(appointmentRepository.countByClinicAndStatus(clinic, AppointmentStatus.CANCELLED))
                .noShowCount(appointmentRepository.countByClinicAndStatus(clinic, AppointmentStatus.NO_SHOW))
                .build();
    }

    @Transactional(readOnly = true)
    public ClinicOperationalSummaryResponse getClinicOperationalSummary(User currentUser, UUID clinicId) {
        if (!tenantSecurityService.hasClinicAccess(clinicId)) {
            throw new SecurityException("Access Denied: You are not authorized to view operational summary for this clinic");
        }
        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new IllegalArgumentException("Clinic not found"));

        ZoneId zone = ZoneId.of("Asia/Kolkata");
        LocalDate today = LocalDate.now(zone);
        OffsetDateTime startOfDay = today.atStartOfDay(zone).toOffsetDateTime();
        OffsetDateTime endOfDay = startOfDay.plusDays(1).minusNanos(1);

        List<Appointment> todayApts = appointmentRepository.findByClinicAndScheduledStartBetweenOrderByScheduledStartAsc(clinic, startOfDay, endOfDay);

        long total = todayApts.size();
        long waiting = todayApts.stream().filter(a -> a.getStatus() == AppointmentStatus.CHECKED_IN || a.getStatus() == AppointmentStatus.IN_QUEUE).count();
        long inProgress = todayApts.stream().filter(a -> a.getStatus() == AppointmentStatus.IN_PROGRESS).count();
        long completed = todayApts.stream().filter(a -> a.getStatus() == AppointmentStatus.COMPLETED).count();
        long cancelled = todayApts.stream().filter(a -> a.getStatus() == AppointmentStatus.CANCELLED).count();
        long noShow = todayApts.stream().filter(a -> a.getStatus() == AppointmentStatus.NO_SHOW).count();

        List<Appointment> followUpApts = appointmentRepository.findByClinicAndFollowUpRequiredTrueOrderByFollowUpDueDateAsc(clinic);
        long pending = 0;
        long dueSoon = 0;
        long overdue = 0;
        for (Appointment apt : followUpApts) {
            FollowUpStatus status = deriveFollowUpStatus(apt);
            if (status == FollowUpStatus.PENDING) {
                pending++;
                if (apt.getFollowUpDueDate() != null && apt.getFollowUpDueDate().isBefore(today.plusDays(8))) {
                    dueSoon++;
                }
            } else if (status == FollowUpStatus.DUE) {
                dueSoon++;
            } else if (status == FollowUpStatus.OVERDUE) {
                overdue++;
            }
        }

        long attendanceAttention = 0;
        for (Appointment apt : todayApts) {
            if (apt.getStatus() != AppointmentStatus.COMPLETED && apt.getStatus() != AppointmentStatus.CANCELLED) {
                try {
                    AttendancePredictionResponse pred = getAttendancePrediction(currentUser, apt.getId());
                    if ("HIGH".equalsIgnoreCase(pred.getRiskLevel()) || "MEDIUM".equalsIgnoreCase(pred.getRiskLevel())) {
                        attendanceAttention++;
                    }
                } catch (Exception ignored) {}
            }
        }

        return ClinicOperationalSummaryResponse.builder()
                .date(today.toString())
                .totalAppointments(total)
                .waiting(waiting)
                .inProgress(inProgress)
                .completed(completed)
                .cancelled(cancelled)
                .noShow(noShow)
                .pendingFollowUpsCount(pending)
                .dueSoonFollowUpsCount(dueSoon)
                .overdueFollowUpsCount(overdue)
                .attendanceAttentionCount(attendanceAttention)
                .build();
    }

    @Transactional(readOnly = true)
    public List<ProviderActivityResponse> getClinicProviderActivity(User currentUser, UUID clinicId) {
        if (!tenantSecurityService.hasClinicAccess(clinicId)) {
            throw new SecurityException("Access Denied: You are not authorized to view provider activity for this clinic");
        }
        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new IllegalArgumentException("Clinic not found"));

        ZoneId zone = ZoneId.of("Asia/Kolkata");
        OffsetDateTime startOfDay = LocalDate.now(zone).atStartOfDay(zone).toOffsetDateTime();
        OffsetDateTime endOfDay = startOfDay.plusDays(1).minusNanos(1);

        List<com.carebridge.clinic.ClinicMember> members = clinicMemberRepository.findByClinicIdAndStatus(clinicId, ClinicMemberStatus.ACTIVE);
        List<ProviderActivityResponse> activities = new ArrayList<>();

        for (com.carebridge.clinic.ClinicMember member : members) {
            User user = member.getUser();
            if (user.getRole() == UserRole.PROVIDER) {
                List<Appointment> provApts = appointmentRepository.findByProviderAndScheduledStartBetweenOrderByScheduledStartAsc(user, startOfDay, endOfDay);
                long total = provApts.size();
                long completed = provApts.stream().filter(a -> a.getStatus() == AppointmentStatus.COMPLETED).count();
                long waiting = provApts.stream().filter(a -> a.getStatus() == AppointmentStatus.CHECKED_IN || a.getStatus() == AppointmentStatus.IN_QUEUE).count();
                long inProgress = provApts.stream().filter(a -> a.getStatus() == AppointmentStatus.IN_PROGRESS).count();

                activities.add(ProviderActivityResponse.builder()
                        .providerUserId(user.getId())
                        .providerName(user.getEmail() != null ? user.getEmail().split("@")[0] : "Provider")
                        .providerEmail(user.getEmail())
                        .todayAppointments(total)
                        .completed(completed)
                        .waiting(waiting)
                        .inProgress(inProgress)
                        .build());
            }
        }
        return activities;
    }

    @Transactional(readOnly = true)
    public ClinicOperationalSummaryResponse getProviderTodaySummary(User provider, UUID clinicId) {
        if (!tenantSecurityService.hasClinicAccess(clinicId)) {
            throw new SecurityException("Access Denied: You do not have access to this clinic");
        }
        ZoneId zone = ZoneId.of("Asia/Kolkata");
        LocalDate today = LocalDate.now(zone);
        OffsetDateTime startOfDay = today.atStartOfDay(zone).toOffsetDateTime();
        OffsetDateTime endOfDay = startOfDay.plusDays(1).minusNanos(1);

        List<Appointment> todayApts = appointmentRepository.findByProviderAndScheduledStartBetweenOrderByScheduledStartAsc(provider, startOfDay, endOfDay);

        long total = todayApts.size();
        long waiting = todayApts.stream().filter(a -> a.getStatus() == AppointmentStatus.CHECKED_IN || a.getStatus() == AppointmentStatus.IN_QUEUE).count();
        long inProgress = todayApts.stream().filter(a -> a.getStatus() == AppointmentStatus.IN_PROGRESS).count();
        long completed = todayApts.stream().filter(a -> a.getStatus() == AppointmentStatus.COMPLETED).count();
        long cancelled = todayApts.stream().filter(a -> a.getStatus() == AppointmentStatus.CANCELLED).count();
        long noShow = todayApts.stream().filter(a -> a.getStatus() == AppointmentStatus.NO_SHOW).count();

        return ClinicOperationalSummaryResponse.builder()
                .date(today.toString())
                .totalAppointments(total)
                .waiting(waiting)
                .inProgress(inProgress)
                .completed(completed)
                .cancelled(cancelled)
                .noShow(noShow)
                .build();
    }

    @Transactional
    public AppointmentResponse updateAppointmentStatus(User currentUser, UUID appointmentId, UpdateAppointmentStatusRequest req) {
        Appointment apt = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new IllegalArgumentException("Appointment not found: " + appointmentId));

        validateAccessToAppointment(currentUser, apt);

        AppointmentStatus target = req.getStatus();
        AppointmentStatus current = apt.getStatus();

        // Enforce Lifecycle Transition Engine Rules
        if (!current.canTransitionTo(target)) {
            throw new IllegalStateException("Invalid Lifecycle Transition: Cannot change appointment status from " + current + " to " + target);
        }

        OffsetDateTime now = OffsetDateTime.now(ZoneId.of("Asia/Kolkata"));
        apt.setStatus(target);
        if (req.getNotes() != null) {
            apt.setNotes(req.getNotes());
        }

        if (target == AppointmentStatus.CHECKED_IN || target == AppointmentStatus.IN_QUEUE) {
            if (apt.getCheckedInAt() == null) {
                apt.setCheckedInAt(now);
            }
            notificationService.createNotification(
                    apt.getProvider(),
                    "PATIENT_CHECKED_IN",
                    "Patient Arrival Alert",
                    "Patient " + apt.getPatient().getEmail().split("@")[0] + " has checked in for appointment: " + apt.getReason() + "."
            );
        } else if (target == AppointmentStatus.IN_PROGRESS) {
            if (apt.getStartedAt() == null) {
                apt.setStartedAt(now);
            }
        } else if (target == AppointmentStatus.COMPLETED) {
            if (apt.getCompletedAt() == null) {
                apt.setCompletedAt(now);
            }
            notificationService.createNotification(
                    apt.getPatient(),
                    "VISIT_COMPLETED",
                    "Visit Completed",
                    "Your visit at " + apt.getClinic().getName() + " with " + apt.getProvider().getEmail() + " is marked completed."
            );
        } else if (target == AppointmentStatus.CANCELLED) {
            User recipient = currentUser.getId().equals(apt.getPatient().getId()) ? apt.getProvider() : apt.getPatient();
            notificationService.createNotification(
                    recipient,
                    "APPOINTMENT_CANCELLED",
                    "Appointment Cancelled",
                    "Appointment for " + apt.getReason() + " at " + apt.getClinic().getName() + " was cancelled."
            );
        }

        // Process Follow-Up Fields & Enforce Guardrails #2, #3, #4, #9
        if (req.getFollowUpRequired() != null) {
            // Guardrail 9: Patients cannot set follow-up requirements
            if (currentUser.getRole() == UserRole.PATIENT) {
                throw new SecurityException("Access Denied: Patients cannot document or modify follow-up requirements.");
            }

            if (Boolean.TRUE.equals(req.getFollowUpRequired())) {
                LocalDate dueDate = req.getFollowUpDueDate();
                if (dueDate == null && req.getFollowUpDays() != null) {
                    LocalDate visitDate = apt.getCompletedAt() != null ? apt.getCompletedAt().toLocalDate() : apt.getScheduledStart().toLocalDate();
                    dueDate = visitDate.plusDays(req.getFollowUpDays());
                }

                // Guardrail 2: followUpDueDate MUST be provided when followUpRequired is true
                if (dueDate == null) {
                    throw new IllegalArgumentException("Follow-up due date is required when follow-up is marked as required.");
                }

                // Guardrail 4: followUpDueDate cannot be earlier than completed visit date
                LocalDate visitDate = apt.getCompletedAt() != null ? apt.getCompletedAt().toLocalDate() : apt.getScheduledStart().toLocalDate();
                if (dueDate.isBefore(visitDate)) {
                    throw new IllegalArgumentException("Follow-up due date cannot be earlier than the completed visit date.");
                }

                apt.setFollowUpRequired(true);
                apt.setFollowUpDueDate(dueDate);
                apt.setFollowUpNote(req.getFollowUpNote() != null ? req.getFollowUpNote().trim() : null);
            } else {
                // Guardrail 2: When followUpRequired == false, clear due date and note
                apt.setFollowUpRequired(false);
                apt.setFollowUpDueDate(null);
                apt.setFollowUpNote(null);
            }
        }

        Appointment updated = appointmentRepository.save(apt);
        return AppointmentResponse.fromEntity(updated, deriveFollowUpStatus(updated));
    }

    // Dedicated endpoint method for updating follow-up parameters
    @Transactional
    public AppointmentResponse updateFollowUp(User currentUser, UUID appointmentId, UpdateAppointmentStatusRequest req) {
        Appointment apt = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new IllegalArgumentException("Appointment not found: " + appointmentId));

        validateAccessToAppointment(currentUser, apt);

        // Guardrail 9: Only provider assigned or clinic admin can update follow-up
        if (currentUser.getRole() == UserRole.PATIENT) {
            throw new SecurityException("Access Denied: Patients cannot document or modify follow-up requirements.");
        }

        if (req.getFollowUpRequired() != null) {
            if (Boolean.TRUE.equals(req.getFollowUpRequired())) {
                LocalDate dueDate = req.getFollowUpDueDate();
                if (dueDate == null && req.getFollowUpDays() != null) {
                    LocalDate visitDate = apt.getCompletedAt() != null ? apt.getCompletedAt().toLocalDate() : apt.getScheduledStart().toLocalDate();
                    dueDate = visitDate.plusDays(req.getFollowUpDays());
                }

                if (dueDate == null) {
                    throw new IllegalArgumentException("Follow-up due date is required when follow-up is marked as required.");
                }

                LocalDate visitDate = apt.getCompletedAt() != null ? apt.getCompletedAt().toLocalDate() : apt.getScheduledStart().toLocalDate();
                if (dueDate.isBefore(visitDate)) {
                    throw new IllegalArgumentException("Follow-up due date cannot be earlier than the completed visit date.");
                }

                apt.setFollowUpRequired(true);
                apt.setFollowUpDueDate(dueDate);
                apt.setFollowUpNote(req.getFollowUpNote() != null ? req.getFollowUpNote().trim() : null);
            } else {
                apt.setFollowUpRequired(false);
                apt.setFollowUpDueDate(null);
                apt.setFollowUpNote(null);
            }
        }

        Appointment updated = appointmentRepository.save(apt);
        return AppointmentResponse.fromEntity(updated, deriveFollowUpStatus(updated));
    }

    // FollowUpStatus Derivation Engine (Guardrails #5 & #6)
    public FollowUpStatus deriveFollowUpStatus(Appointment apt) {
        if (!Boolean.TRUE.equals(apt.getFollowUpRequired())) {
            return FollowUpStatus.NOT_REQUIRED;
        }

        // Guardrail #6: Search for qualifying child appointment linked via parent_appointment_id
        Optional<Appointment> qualifyingChild = appointmentRepository.findFirstByParentAppointmentAndStatusNotIn(
                apt, List.of(AppointmentStatus.CANCELLED));

        if (qualifyingChild.isPresent()) {
            return FollowUpStatus.SCHEDULED;
        }

        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        LocalDate dueDate = apt.getFollowUpDueDate();
        if (dueDate == null) {
            return FollowUpStatus.PENDING;
        }

        if (dueDate.isEqual(today)) {
            return FollowUpStatus.DUE;
        } else if (dueDate.isBefore(today)) {
            return FollowUpStatus.OVERDUE;
        } else {
            return FollowUpStatus.PENDING;
        }
    }

    // Provider / Admin Follow-Up Attention List
    @Transactional(readOnly = true)
    public List<FollowUpItemResponse> getClinicFollowUps(User currentUser, UUID clinicId) {
        if (!tenantSecurityService.hasClinicAccess(clinicId)) {
            throw new SecurityException("Access Denied: You do not have permission to view follow-ups for clinic " + clinicId);
        }

        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new IllegalArgumentException("Clinic not found: " + clinicId));

        List<Appointment> followUpRequiredAppts = appointmentRepository.findByClinicAndFollowUpRequiredTrueOrderByFollowUpDueDateAsc(clinic);
        List<FollowUpItemResponse> items = new ArrayList<>();

        for (Appointment apt : followUpRequiredAppts) {
            FollowUpStatus status = deriveFollowUpStatus(apt);
            Optional<Appointment> qualifyingChild = appointmentRepository.findFirstByParentAppointmentAndStatusNotIn(
                    apt, List.of(AppointmentStatus.CANCELLED));

            items.add(FollowUpItemResponse.builder()
                    .appointmentId(apt.getId())
                    .patientUserId(apt.getPatient().getId())
                    .patientName(apt.getPatient().getEmail().split("@")[0])
                    .patientEmail(apt.getPatient().getEmail())
                    .providerUserId(apt.getProvider().getId())
                    .providerEmail(apt.getProvider().getEmail())
                    .clinicId(apt.getClinic().getId())
                    .clinicName(apt.getClinic().getName())
                    .completedAt(apt.getCompletedAt())
                    .followUpRequired(apt.getFollowUpRequired())
                    .followUpDueDate(apt.getFollowUpDueDate())
                    .followUpNote(apt.getFollowUpNote())
                    .followUpStatus(status)
                    .qualifyingAppointmentId(qualifyingChild.map(Appointment::getId).orElse(null))
                    .qualifyingScheduledStart(qualifyingChild.map(Appointment::getScheduledStart).orElse(null))
                    .build());
        }

        return items;
    }

    // Admin Operational Follow-Up Summary (Guardrail #7: DUE_SOON = due date in future within next 7 calendar days)
    @Transactional(readOnly = true)
    public FollowUpSummary getClinicFollowUpSummary(User currentUser, UUID clinicId) {
        if (!tenantSecurityService.hasClinicAccess(clinicId)) {
            throw new SecurityException("Access Denied: You do not have permission to view follow-up summary for clinic " + clinicId);
        }

        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new IllegalArgumentException("Clinic not found: " + clinicId));

        List<Appointment> followUpAppts = appointmentRepository.findByClinicAndFollowUpRequiredTrueOrderByFollowUpDueDateAsc(clinic);
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));

        long pendingCount = 0;
        long dueCount = 0;
        long dueSoonCount = 0;
        long overdueCount = 0;
        long scheduledCount = 0;

        for (Appointment apt : followUpAppts) {
            FollowUpStatus status = deriveFollowUpStatus(apt);
            if (status == FollowUpStatus.SCHEDULED) {
                scheduledCount++;
            } else if (status == FollowUpStatus.DUE) {
                dueCount++;
            } else if (status == FollowUpStatus.OVERDUE) {
                overdueCount++;
            } else if (status == FollowUpStatus.PENDING) {
                pendingCount++;
                LocalDate dueDate = apt.getFollowUpDueDate();
                if (dueDate != null && dueDate.isAfter(today) && !dueDate.isAfter(today.plusDays(7))) {
                    dueSoonCount++;
                }
            }
        }

        return FollowUpSummary.builder()
                .pendingCount(pendingCount)
                .dueCount(dueCount)
                .dueSoonCount(dueSoonCount)
                .overdueCount(overdueCount)
                .scheduledCount(scheduledCount)
                .totalFollowUpRequiredCount(followUpAppts.size())
                .build();
    }

    private void validateAccessToAppointment(User currentUser, Appointment apt) {
        boolean isPatientOwner = apt.getPatient().getId().equals(currentUser.getId());
        boolean isProviderAssigned = apt.getProvider().getId().equals(currentUser.getId());
        boolean isClinicAdmin = tenantSecurityService.hasClinicAccess(apt.getClinic().getId()) && currentUser.getRole() == UserRole.CLINIC_ADMIN;

        if (!isPatientOwner && !isProviderAssigned && !isClinicAdmin) {
            throw new SecurityException("Access Denied: You do not have permission to view or manage this appointment.");
        }
    }

    public AttendancePredictionResponse getAttendancePrediction(User currentUser, UUID appointmentId) {
        Appointment apt = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new IllegalArgumentException("Appointment not found: " + appointmentId));

        validateAccessToAppointment(currentUser, apt);

        User patient = apt.getPatient();
        OffsetDateTime cutoff = apt.getScheduledStart();

        long prevAppts = appointmentRepository.countByPatientAndScheduledStartBefore(patient, cutoff);
        long prevNoShows = appointmentRepository.countByPatientAndStatusAndScheduledStartBefore(patient, AppointmentStatus.NO_SHOW, cutoff);
        long prevCancels = appointmentRepository.countByPatientAndStatusAndScheduledStartBefore(patient, AppointmentStatus.CANCELLED, cutoff);

        int leadDays = (apt.getCreatedAt() != null && apt.getScheduledStart() != null)
                ? (int) Math.max(0, java.time.Duration.between(apt.getCreatedAt(), apt.getScheduledStart()).toDays())
                : 0;

        int hour = apt.getScheduledStart() != null ? apt.getScheduledStart().getHour() : 10;
        int dayOfWeek = apt.getScheduledStart() != null ? apt.getScheduledStart().getDayOfWeek().getValue() - 1 : 0;

        Map<String, Object> payload = new HashMap<>();
        payload.put("appointment_id", apt.getId().toString());
        payload.put("previous_appointments", (int) prevAppts);
        payload.put("previous_no_shows", (int) prevNoShows);
        payload.put("previous_cancellations", (int) prevCancels);
        payload.put("booking_lead_days", leadDays);
        payload.put("appointment_hour", hour);
        payload.put("appointment_day_of_week", dayOfWeek);

        Map<String, Object> aiRes = aiServiceClient.predictAttendance(payload);

        return AttendancePredictionResponse.builder()
                .appointmentId(apt.getId())
                .probability(aiRes.get("probability") != null ? ((Number) aiRes.get("probability")).doubleValue() : null)
                .riskLevel((String) aiRes.get("risk_level"))
                .factors((List<String>) aiRes.get("factors"))
                .modelVersion((String) aiRes.get("model_version"))
                .isColdStart((Boolean) aiRes.get("is_cold_start"))
                .predictedAt((String) aiRes.get("predicted_at"))
                .disclaimer((String) aiRes.get("disclaimer"))
                .build();
    }

    public List<AttendancePredictionResponse> getClinicAttendancePredictions(User currentUser, UUID clinicId) {
        if (!tenantSecurityService.hasClinicAccess(clinicId)) {
            throw new SecurityException("Access Denied: You do not have permission to view predictions for clinic " + clinicId);
        }

        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new IllegalArgumentException("Clinic not found: " + clinicId));

        OffsetDateTime startOfDay = OffsetDateTime.now().withHour(0).withMinute(0).withSecond(0);
        OffsetDateTime endOfDay = startOfDay.plusDays(1);

        List<Appointment> todayAppts = appointmentRepository.findByClinicAndScheduledStartBetweenOrderByScheduledStartAsc(clinic, startOfDay, endOfDay);
        List<AttendancePredictionResponse> predictions = new ArrayList<>();

        for (Appointment apt : todayAppts) {
            try {
                predictions.add(getAttendancePrediction(currentUser, apt.getId()));
            } catch (Exception e) {
                // Safe fallback for individual failed predictions
            }
        }
        return predictions;
    }

    @Transactional
    public Map<String, Object> sendPriorityReminder(User currentUser, UUID appointmentId) {
        Appointment apt = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new IllegalArgumentException("Appointment not found: " + appointmentId));

        boolean isProviderAssigned = apt.getProvider().getId().equals(currentUser.getId());
        boolean isClinicAdmin = tenantSecurityService.hasClinicAccess(apt.getClinic().getId()) && currentUser.getRole() == UserRole.CLINIC_ADMIN;

        if (!isProviderAssigned && !isClinicAdmin) {
            throw new SecurityException("Access Denied: Only assigned providers or clinic admins can send priority reminders.");
        }

        String formattedTime = apt.getScheduledStart() != null 
                ? apt.getScheduledStart().format(DateTimeFormatter.ofPattern("MMM dd, yyyy 'at' hh:mm a"))
                : "your scheduled time";

        notificationService.createNotification(
                apt.getPatient(),
                "PRIORITY_APPOINTMENT_REMINDER",
                "Appointment Reminder & Confirmation",
                "Reminder for your upcoming visit at " + apt.getClinic().getName() + " on " + formattedTime + ". Please reply or check in."
        );

        return Map.of(
                "message", "Priority reminder sent successfully to patient " + apt.getPatient().getEmail(),
                "appointmentId", apt.getId().toString(),
                "status", "SENT"
        );
    }

    @Transactional(readOnly = true)
    public List<AvailableSlotResponse> getAvailableSlots(UUID clinicId, UUID providerUserId, LocalDate date) {
        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new IllegalArgumentException("Clinic not found: " + clinicId));
        User provider = userRepository.findById(providerUserId)
                .orElseThrow(() -> new IllegalArgumentException("Provider user not found: " + providerUserId));

        ZoneId zoneId = ZoneId.of("Asia/Kolkata");
        OffsetDateTime dayStart = date.atTime(9, 0).atZone(zoneId).toOffsetDateTime();
        OffsetDateTime dayEnd = date.atTime(17, 0).atZone(zoneId).toOffsetDateTime();

        List<Appointment> existingList = appointmentRepository.findByProviderAndScheduledStartBetweenOrderByScheduledStartAsc(
                provider, dayStart, dayEnd);

        List<AvailableSlotResponse> slots = new ArrayList<>();
        OffsetDateTime current = dayStart;
        DateTimeFormatter timeFormatter = DateTimeFormatter.ofPattern("hh:mm a").withZone(zoneId);

        while (current.isBefore(dayEnd)) {
            OffsetDateTime slotEnd = current.plusMinutes(30);

            final OffsetDateTime slotS = current;
            boolean isBooked = existingList.stream().anyMatch(apt ->
                    apt.getStatus() != AppointmentStatus.CANCELLED &&
                    slotS.isBefore(apt.getScheduledEnd()) &&
                    slotEnd.isAfter(apt.getScheduledStart()));

            boolean isPast = current.isBefore(OffsetDateTime.now());

            slots.add(AvailableSlotResponse.builder()
                    .scheduledStart(current)
                    .scheduledEnd(slotEnd)
                    .formattedTime(timeFormatter.format(current))
                    .available(!isBooked && !isPast)
                    .build());

            current = slotEnd;
        }

        return slots;
    }
}
