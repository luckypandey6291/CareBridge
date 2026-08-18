package com.carebridge.appointment;

import com.carebridge.access.AccessStatus;
import com.carebridge.access.PatientProviderAccess;
import com.carebridge.access.PatientProviderAccessRepository;
import com.carebridge.appointment.dto.*;
import com.carebridge.clinic.*;
import com.carebridge.notification.service.NotificationService;
import com.carebridge.security.TenantSecurityService;
import com.carebridge.security.UserPrincipal;
import com.carebridge.user.User;
import com.carebridge.user.UserRepository;
import com.carebridge.user.UserRole;
import com.carebridge.user.UserStatus;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
public class ClinicFlowPhase4VerificationTest {

    @Autowired
    private AppointmentService appointmentService;

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private ClinicRepository clinicRepository;

    @Autowired
    private ClinicMemberRepository clinicMemberRepository;

    @Autowired
    private UserRepository userRepository;

    private Clinic clinicA;
    private Clinic clinicB;

    private User patientA;
    private User patientB;

    private User providerA;
    private User providerB;

    private User adminA;
    private User adminB;

    @BeforeEach
    public void setUp() {
        appointmentRepository.deleteAll();

        // 1. Clinics
        clinicA = clinicRepository.save(Clinic.builder().name("Test Clinic A").slug("clinic-a").status(ClinicStatus.ACTIVE).build());
        clinicB = clinicRepository.save(Clinic.builder().name("Test Clinic B").slug("clinic-b").status(ClinicStatus.ACTIVE).build());

        // 2. Patients
        patientA = userRepository.save(User.builder().firebaseUid("uid-patient-a").email("patientA@test.com").role(UserRole.PATIENT).status(UserStatus.ACTIVE).build());
        patientB = userRepository.save(User.builder().firebaseUid("uid-patient-b").email("patientB@test.com").role(UserRole.PATIENT).status(UserStatus.ACTIVE).build());

        // 3. Providers
        providerA = userRepository.save(User.builder().firebaseUid("uid-provider-a").email("providerA@test.com").role(UserRole.PROVIDER).status(UserStatus.ACTIVE).build());
        providerB = userRepository.save(User.builder().firebaseUid("uid-provider-b").email("providerB@test.com").role(UserRole.PROVIDER).status(UserStatus.ACTIVE).build());

        // Provider A in Clinic A
        clinicMemberRepository.save(ClinicMember.builder().clinic(clinicA).user(providerA).memberRole(ClinicMemberRole.PROVIDER).status(ClinicMemberStatus.ACTIVE).build());
        // Provider B in Clinic B
        clinicMemberRepository.save(ClinicMember.builder().clinic(clinicB).user(providerB).memberRole(ClinicMemberRole.PROVIDER).status(ClinicMemberStatus.ACTIVE).build());

        // 4. Admins
        adminA = userRepository.save(User.builder().firebaseUid("uid-admin-a").email("adminA@test.com").role(UserRole.CLINIC_ADMIN).status(UserStatus.ACTIVE).build());
        adminB = userRepository.save(User.builder().firebaseUid("uid-admin-b").email("adminB@test.com").role(UserRole.CLINIC_ADMIN).status(UserStatus.ACTIVE).build());

        // Admin A in Clinic A
        clinicMemberRepository.save(ClinicMember.builder().clinic(clinicA).user(adminA).memberRole(ClinicMemberRole.CLINIC_ADMIN).status(ClinicMemberStatus.ACTIVE).build());
        // Admin B in Clinic B
        clinicMemberRepository.save(ClinicMember.builder().clinic(clinicB).user(adminB).memberRole(ClinicMemberRole.CLINIC_ADMIN).status(ClinicMemberStatus.ACTIVE).build());
    }

    @AfterEach
    public void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void setAuthUser(User user) {
        UserPrincipal principal = new UserPrincipal(user);
        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @Test
    @DisplayName("1. Appointment Lifecycle: Valid Transitions (SCHEDULED -> CHECKED_IN -> IN_QUEUE -> IN_PROGRESS -> COMPLETED)")
    public void testValidAppointmentLifecycle() {
        setAuthUser(patientA);
        OffsetDateTime start = OffsetDateTime.now(ZoneId.of("Asia/Kolkata")).plusHours(1);
        CreateAppointmentRequest req = CreateAppointmentRequest.builder()
                .clinicId(clinicA.getId())
                .providerUserId(providerA.getId())
                .scheduledStart(start)
                .scheduledEnd(start.plusMinutes(30))
                .reason("Lifecycle Test")
                .build();

        AppointmentResponse apt = appointmentService.createAppointment(patientA, req);
        assertEquals(AppointmentStatus.SCHEDULED, apt.getStatus());

        // SCHEDULED -> CHECKED_IN
        apt = appointmentService.updateAppointmentStatus(patientA, apt.getId(), UpdateAppointmentStatusRequest.builder().status(AppointmentStatus.CHECKED_IN).build());
        assertEquals(AppointmentStatus.CHECKED_IN, apt.getStatus());
        assertNotNull(apt.getCheckedInAt());

        // CHECKED_IN -> IN_QUEUE
        setAuthUser(providerA);
        apt = appointmentService.updateAppointmentStatus(providerA, apt.getId(), UpdateAppointmentStatusRequest.builder().status(AppointmentStatus.IN_QUEUE).build());
        assertEquals(AppointmentStatus.IN_QUEUE, apt.getStatus());

        // IN_QUEUE -> IN_PROGRESS
        apt = appointmentService.updateAppointmentStatus(providerA, apt.getId(), UpdateAppointmentStatusRequest.builder().status(AppointmentStatus.IN_PROGRESS).build());
        assertEquals(AppointmentStatus.IN_PROGRESS, apt.getStatus());
        assertNotNull(apt.getStartedAt());

        // IN_PROGRESS -> COMPLETED
        apt = appointmentService.updateAppointmentStatus(providerA, apt.getId(), UpdateAppointmentStatusRequest.builder().status(AppointmentStatus.COMPLETED).build());
        assertEquals(AppointmentStatus.COMPLETED, apt.getStatus());
        assertNotNull(apt.getCompletedAt());
    }

    @Test
    @DisplayName("1b. Appointment Lifecycle: Invalid Transitions Rejection")
    public void testInvalidAppointmentLifecycleTransitions() {
        setAuthUser(patientA);
        OffsetDateTime start = OffsetDateTime.now(ZoneId.of("Asia/Kolkata")).plusHours(1);
        CreateAppointmentRequest req = CreateAppointmentRequest.builder()
                .clinicId(clinicA.getId())
                .providerUserId(providerA.getId())
                .scheduledStart(start)
                .scheduledEnd(start.plusMinutes(30))
                .reason("Invalid Transition Test")
                .build();

        AppointmentResponse apt = appointmentService.createAppointment(patientA, req);

        // SCHEDULED -> COMPLETED (Invalid)
        assertThrows(IllegalStateException.class, () ->
                appointmentService.updateAppointmentStatus(patientA, apt.getId(), UpdateAppointmentStatusRequest.builder().status(AppointmentStatus.COMPLETED).build())
        );

        // Transition to COMPLETED validly first
        appointmentService.updateAppointmentStatus(patientA, apt.getId(), UpdateAppointmentStatusRequest.builder().status(AppointmentStatus.CHECKED_IN).build());
        setAuthUser(providerA);
        appointmentService.updateAppointmentStatus(providerA, apt.getId(), UpdateAppointmentStatusRequest.builder().status(AppointmentStatus.IN_PROGRESS).build());
        AppointmentResponse completedApt = appointmentService.updateAppointmentStatus(providerA, apt.getId(), UpdateAppointmentStatusRequest.builder().status(AppointmentStatus.COMPLETED).build());

        // COMPLETED -> SCHEDULED (Invalid)
        assertThrows(IllegalStateException.class, () ->
                appointmentService.updateAppointmentStatus(providerA, completedApt.getId(), UpdateAppointmentStatusRequest.builder().status(AppointmentStatus.SCHEDULED).build())
        );

        // COMPLETED -> IN_PROGRESS (Invalid)
        assertThrows(IllegalStateException.class, () ->
                appointmentService.updateAppointmentStatus(providerA, completedApt.getId(), UpdateAppointmentStatusRequest.builder().status(AppointmentStatus.IN_PROGRESS).build())
        );
    }

    @Test
    @DisplayName("2. Provider Overlapping Time Conflict Test")
    public void testProviderConflictOverlappingIntervals() {
        setAuthUser(patientA);
        OffsetDateTime start = OffsetDateTime.now(ZoneId.of("Asia/Kolkata")).plusHours(2);
        CreateAppointmentRequest req1 = CreateAppointmentRequest.builder()
                .clinicId(clinicA.getId())
                .providerUserId(providerA.getId())
                .scheduledStart(start)
                .scheduledEnd(start.plusMinutes(30))
                .reason("Slot 1")
                .build();

        appointmentService.createAppointment(patientA, req1);

        // Overlapping slot for Same Provider in Same Clinic
        setAuthUser(patientB);
        CreateAppointmentRequest reqOverlapping = CreateAppointmentRequest.builder()
                .clinicId(clinicA.getId())
                .providerUserId(providerA.getId())
                .scheduledStart(start.plusMinutes(15))
                .scheduledEnd(start.plusMinutes(45))
                .reason("Slot Overlap")
                .build();

        // Must throw IllegalStateException (HTTP 409)
        assertThrows(IllegalStateException.class, () -> appointmentService.createAppointment(patientB, reqOverlapping));
    }

    @Test
    @DisplayName("3. Patient Authorization Test: Patient A cannot manage Patient B appointment")
    public void testPatientAuthorizationIsolation() {
        setAuthUser(patientB);
        OffsetDateTime start = OffsetDateTime.now(ZoneId.of("Asia/Kolkata")).plusHours(3);
        CreateAppointmentRequest req = CreateAppointmentRequest.builder()
                .clinicId(clinicA.getId())
                .providerUserId(providerA.getId())
                .scheduledStart(start)
                .scheduledEnd(start.plusMinutes(30))
                .reason("Patient B Apt")
                .build();

        AppointmentResponse aptB = appointmentService.createAppointment(patientB, req);

        // Switch security context to Patient A
        setAuthUser(patientA);

        // Patient A attempts to view Patient B's appointment -> SecurityException (403)
        assertThrows(SecurityException.class, () -> appointmentService.getAppointment(patientA, aptB.getId()));

        // Patient A attempts to update Patient B's appointment -> SecurityException (403)
        assertThrows(SecurityException.class, () ->
                appointmentService.updateAppointmentStatus(patientA, aptB.getId(), UpdateAppointmentStatusRequest.builder().status(AppointmentStatus.CHECKED_IN).build())
        );
    }

    @Test
    @DisplayName("4. Provider Authorization Test: Provider A cannot start/complete Provider B appointment")
    public void testProviderAuthorizationIsolation() {
        setAuthUser(patientA);
        OffsetDateTime start = OffsetDateTime.now(ZoneId.of("Asia/Kolkata")).plusHours(4);
        CreateAppointmentRequest reqB = CreateAppointmentRequest.builder()
                .clinicId(clinicB.getId())
                .providerUserId(providerB.getId())
                .scheduledStart(start)
                .scheduledEnd(start.plusMinutes(30))
                .reason("Provider B Apt")
                .build();

        AppointmentResponse aptB = appointmentService.createAppointment(patientA, reqB);

        // Switch security context to Provider A
        setAuthUser(providerA);

        // Provider A attempts to start Provider B's appointment -> SecurityException (403)
        assertThrows(SecurityException.class, () ->
                appointmentService.updateAppointmentStatus(providerA, aptB.getId(), UpdateAppointmentStatusRequest.builder().status(AppointmentStatus.IN_PROGRESS).build())
        );
    }

    @Test
    @DisplayName("5. Clinic Tenant Isolation Test: Admin A cannot access Clinic B appointments")
    public void testClinicTenantIsolation() {
        OffsetDateTime start = OffsetDateTime.now(ZoneId.of("Asia/Kolkata")).plusHours(5);

        CreateAppointmentRequest reqCrossProvider = CreateAppointmentRequest.builder()
                .clinicId(clinicA.getId())
                .patientUserId(patientA.getId())
                .providerUserId(providerB.getId())
                .scheduledStart(start)
                .scheduledEnd(start.plusMinutes(30))
                .reason("Cross Provider Test")
                .build();

        // Admin B attempting to create appointment in Clinic A -> SecurityException (403)
        setAuthUser(adminB);
        assertThrows(SecurityException.class, () -> appointmentService.createAppointment(adminB, reqCrossProvider));

        // Admin A attempting to assign Provider B (belonging only to Clinic B) to Clinic A appointment -> IllegalArgumentException (400)
        setAuthUser(adminA);
        assertThrows(IllegalArgumentException.class, () -> appointmentService.createAppointment(adminA, reqCrossProvider));
    }
}
