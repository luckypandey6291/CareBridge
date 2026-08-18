package com.carebridge.bootstrap;

import com.carebridge.access.AccessStatus;
import com.carebridge.access.PatientProviderAccess;
import com.carebridge.access.PatientProviderAccessRepository;
import com.carebridge.appointment.Appointment;
import com.carebridge.appointment.AppointmentRepository;
import com.carebridge.appointment.AppointmentStatus;
import com.carebridge.clinic.*;
import com.carebridge.user.User;
import com.carebridge.user.UserRepository;
import com.carebridge.user.UserRole;
import com.carebridge.user.UserStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.ZoneId;

@Component
public class DevBootstrapService implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DevBootstrapService.class);

    private final UserRepository userRepository;
    private final ClinicRepository clinicRepository;
    private final ClinicMemberRepository clinicMemberRepository;
    private final PatientProviderAccessRepository patientProviderAccessRepository;
    private final AppointmentRepository appointmentRepository;

    public DevBootstrapService(UserRepository userRepository,
                               ClinicRepository clinicRepository,
                               ClinicMemberRepository clinicMemberRepository,
                               PatientProviderAccessRepository patientProviderAccessRepository,
                               AppointmentRepository appointmentRepository) {
        this.userRepository = userRepository;
        this.clinicRepository = clinicRepository;
        this.clinicMemberRepository = clinicMemberRepository;
        this.patientProviderAccessRepository = patientProviderAccessRepository;
        this.appointmentRepository = appointmentRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        log.info("Checking CareBridge Phase 4 synthetic seed data...");

        // 1. Seed Demo Clinic
        Clinic clinic = clinicRepository.findBySlug("carebridge-central")
                .orElseGet(() -> clinicRepository.save(Clinic.builder()
                        .name("CareBridge Kolkata Central Clinic")
                        .slug("carebridge-central")
                        .status(ClinicStatus.ACTIVE)
                        .build()));

        // 2. Seed Demo Patient
        User patient = userRepository.findByEmail("patient@carebridge.test")
                .orElseGet(() -> userRepository.save(User.builder()
                        .firebaseUid("dev-uid-patient-carebridge-test")
                        .email("patient@carebridge.test")
                        .role(UserRole.PATIENT)
                        .status(UserStatus.ACTIVE)
                        .build()));

        // 3. Seed Demo Provider
        User provider = userRepository.findByEmail("provider@carebridge.test")
                .orElseGet(() -> userRepository.save(User.builder()
                        .firebaseUid("dev-uid-provider-carebridge-test")
                        .email("provider@carebridge.test")
                        .role(UserRole.PROVIDER)
                        .status(UserStatus.ACTIVE)
                        .build()));

        clinicMemberRepository.findByClinicIdAndUserId(clinic.getId(), provider.getId())
                .orElseGet(() -> clinicMemberRepository.save(ClinicMember.builder()
                        .clinic(clinic)
                        .user(provider)
                        .memberRole(ClinicMemberRole.PROVIDER)
                        .status(ClinicMemberStatus.ACTIVE)
                        .build()));

        // 4. Seed Demo Clinic Admin
        User admin = userRepository.findByEmail("admin@carebridge.test")
                .orElseGet(() -> userRepository.save(User.builder()
                        .firebaseUid("dev-uid-admin-carebridge-test")
                        .email("admin@carebridge.test")
                        .role(UserRole.CLINIC_ADMIN)
                        .status(UserStatus.ACTIVE)
                        .build()));

        clinicMemberRepository.findByClinicIdAndUserId(clinic.getId(), admin.getId())
                .orElseGet(() -> clinicMemberRepository.save(ClinicMember.builder()
                        .clinic(clinic)
                        .user(admin)
                        .memberRole(ClinicMemberRole.CLINIC_ADMIN)
                        .status(ClinicMemberStatus.ACTIVE)
                        .build()));

        // 5. Seed Demo Patient-Provider Access
        patientProviderAccessRepository.findByPatientUserIdAndProviderUserIdAndClinicIdAndStatus(
                patient.getId(), provider.getId(), clinic.getId(), AccessStatus.ACTIVE)
                .orElseGet(() -> patientProviderAccessRepository.save(PatientProviderAccess.builder()
                        .patientUser(patient)
                        .providerUser(provider)
                        .clinic(clinic)
                        .status(AccessStatus.ACTIVE)
                        .build()));

        // 6. Seed Demo Appointments for ClinicFlow Core (Today Kolkata Time)
        if (appointmentRepository.countByClinic(clinic) == 0) {
            ZoneId zone = ZoneId.of("Asia/Kolkata");
            OffsetDateTime now = OffsetDateTime.now(zone);

            // Apt 1: CHECKED_IN (Waiting in Queue)
            appointmentRepository.save(Appointment.builder()
                    .clinic(clinic)
                    .patient(patient)
                    .provider(provider)
                    .scheduledStart(now.minusMinutes(30))
                    .scheduledEnd(now.plusMinutes(15))
                    .status(AppointmentStatus.CHECKED_IN)
                    .checkedInAt(now.minusMinutes(25))
                    .reason("General Health Checkup & Follow-up")
                    .notes("Patient reported mild symptoms. Scheduled for Kolkata Central Clinic.")
                    .build());

            // Apt 2: SCHEDULED (Later Today)
            appointmentRepository.save(Appointment.builder()
                    .clinic(clinic)
                    .patient(patient)
                    .provider(provider)
                    .scheduledStart(now.plusHours(2))
                    .scheduledEnd(now.plusHours(2).plusMinutes(30))
                    .status(AppointmentStatus.SCHEDULED)
                    .reason("Preventive Care & Policy Review")
                    .notes("Regular preventive consultation.")
                    .build());

            // Apt 3: COMPLETED (Earlier Today)
            appointmentRepository.save(Appointment.builder()
                    .clinic(clinic)
                    .patient(patient)
                    .provider(provider)
                    .scheduledStart(now.minusHours(3))
                    .scheduledEnd(now.minusHours(2).minusMinutes(30))
                    .status(AppointmentStatus.COMPLETED)
                    .checkedInAt(now.minusHours(3).minusMinutes(5))
                    .startedAt(now.minusHours(3))
                    .completedAt(now.minusHours(2).minusMinutes(30))
                    .reason("Initial Clinic Registration")
                    .notes("Completed successfully. Patient registered.")
                    .build());

            log.info("Seeded 3 synthetic demo appointments for ClinicFlow Core.");
        }

        log.info("CareBridge Phase 4 seed data initialized successfully.");
    }
}
