package com.carebridge.appointment;

import com.carebridge.appointment.dto.*;
import com.carebridge.clinic.Clinic;
import com.carebridge.clinic.ClinicMember;
import com.carebridge.clinic.ClinicMemberRepository;
import com.carebridge.clinic.ClinicMemberRole;
import com.carebridge.clinic.ClinicMemberStatus;
import com.carebridge.clinic.ClinicRepository;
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

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
public class ClinicFlowOperationalIntelligenceTest {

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
    private User providerA;
    private User providerB;
    private User adminA;
    private User patient1;

    @BeforeEach
    void setUp() {
        appointmentRepository.deleteAll();
        clinicMemberRepository.deleteAll();
        clinicRepository.deleteAll();
        userRepository.deleteAll();

        // Clinic A
        clinicA = Clinic.builder()
                .name("Metro Healthcare Central")
                .slug("metro-central-" + UUID.randomUUID())
                .status(com.carebridge.clinic.ClinicStatus.ACTIVE)
                .build();
        clinicA = clinicRepository.save(clinicA);

        // Clinic B
        clinicB = Clinic.builder()
                .name("Apex Care Clinic")
                .slug("apex-care-" + UUID.randomUUID())
                .status(com.carebridge.clinic.ClinicStatus.ACTIVE)
                .build();
        clinicB = clinicRepository.save(clinicB);

        // Users
        adminA = userRepository.save(User.builder()
                .email("adminA@metro.com")
                .firebaseUid("fb-adminA-" + UUID.randomUUID())
                .role(UserRole.CLINIC_ADMIN)
                .status(UserStatus.ACTIVE)
                .build());

        providerA = userRepository.save(User.builder()
                .email("dr.sharma@metro.com")
                .firebaseUid("fb-drsharma-" + UUID.randomUUID())
                .role(UserRole.PROVIDER)
                .status(UserStatus.ACTIVE)
                .build());

        providerB = userRepository.save(User.builder()
                .email("dr.roy@apex.com")
                .firebaseUid("fb-drroy-" + UUID.randomUUID())
                .role(UserRole.PROVIDER)
                .status(UserStatus.ACTIVE)
                .build());

        patient1 = userRepository.save(User.builder()
                .email("rahul.sharma@patient.com")
                .firebaseUid("fb-rahul-" + UUID.randomUUID())
                .role(UserRole.PATIENT)
                .status(UserStatus.ACTIVE)
                .build());

        // Clinic Memberships
        clinicMemberRepository.save(ClinicMember.builder()
                .clinic(clinicA).user(adminA).memberRole(ClinicMemberRole.CLINIC_ADMIN).status(ClinicMemberStatus.ACTIVE).build());
        clinicMemberRepository.save(ClinicMember.builder()
                .clinic(clinicA).user(providerA).memberRole(ClinicMemberRole.PROVIDER).status(ClinicMemberStatus.ACTIVE).build());
        clinicMemberRepository.save(ClinicMember.builder()
                .clinic(clinicB).user(providerB).memberRole(ClinicMemberRole.PROVIDER).status(ClinicMemberStatus.ACTIVE).build());
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void setAuthUser(User user) {
        UserPrincipal principal = new UserPrincipal(user);
        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @Test
    @DisplayName("OPERATIONAL-TEST-1: Clinic A Admin -> Clinic A data (✅ 200 OK Allowed)")
    void testAdminAccessClinicADataAllowed() {
        setAuthUser(adminA);

        ZoneId zone = ZoneId.of("Asia/Kolkata");
        LocalDate today = LocalDate.now(zone);
        OffsetDateTime today9am = today.atTime(9, 0).atZone(zone).toOffsetDateTime();
        OffsetDateTime today10am = today.atTime(10, 0).atZone(zone).toOffsetDateTime();

        appointmentRepository.save(Appointment.builder()
                .clinic(clinicA).patient(patient1).provider(providerA)
                .scheduledStart(today9am).scheduledEnd(today9am.plusMinutes(30))
                .status(AppointmentStatus.SCHEDULED).reason("General Checkup")
                .build());

        appointmentRepository.save(Appointment.builder()
                .clinic(clinicA).patient(patient1).provider(providerA)
                .scheduledStart(today10am).scheduledEnd(today10am.plusMinutes(30))
                .status(AppointmentStatus.CHECKED_IN).checkedInAt(today10am)
                .reason("Routine Consultation")
                .build());

        ClinicOperationalSummaryResponse summary = appointmentService.getClinicOperationalSummary(adminA, clinicA.getId());

        assertNotNull(summary);
        assertEquals(2, summary.getTotalAppointments());
        assertEquals(1, summary.getWaiting());
    }

    @Test
    @DisplayName("OPERATIONAL-TEST-2: Clinic A Admin -> Clinic B data (❌ 403 Forbidden)")
    void testAdminAccessClinicBDataDenied() {
        setAuthUser(adminA);

        // Admin A belongs to Clinic A, trying to access Clinic B
        assertThrows(SecurityException.class, () -> {
            appointmentService.getClinicOperationalSummary(adminA, clinicB.getId());
        });

        assertThrows(SecurityException.class, () -> {
            appointmentService.getClinicProviderActivity(adminA, clinicB.getId());
        });
    }

    @Test
    @DisplayName("OPERATIONAL-TEST-3: Provider -> own authorized clinic (✅ 200 OK Allowed)")
    void testProviderAccessOwnAuthorizedClinicAllowed() {
        setAuthUser(providerA);

        ZoneId zone = ZoneId.of("Asia/Kolkata");
        LocalDate today = LocalDate.now(zone);
        OffsetDateTime todayNoon = today.atTime(12, 0).atZone(zone).toOffsetDateTime();

        appointmentRepository.save(Appointment.builder()
                .clinic(clinicA).patient(patient1).provider(providerA)
                .scheduledStart(todayNoon).scheduledEnd(todayNoon.plusMinutes(30))
                .status(AppointmentStatus.IN_PROGRESS)
                .reason("Consultation")
                .build());

        ClinicOperationalSummaryResponse summary = appointmentService.getProviderTodaySummary(providerA, clinicA.getId());

        assertNotNull(summary);
        assertEquals(1, summary.getTotalAppointments());
        assertEquals(1, summary.getInProgress());
    }

    @Test
    @DisplayName("OPERATIONAL-TEST-4: Patient -> operational endpoint (❌ 403 Forbidden)")
    void testPatientAccessOperationalEndpointDenied() {
        setAuthUser(patient1);

        // Patient has no clinic membership and must not access operational endpoints
        assertThrows(SecurityException.class, () -> {
            appointmentService.getClinicOperationalSummary(patient1, clinicA.getId());
        });

        assertThrows(SecurityException.class, () -> {
            appointmentService.getClinicProviderActivity(patient1, clinicA.getId());
        });

        assertThrows(SecurityException.class, () -> {
            appointmentService.getProviderTodaySummary(patient1, clinicA.getId());
        });
    }

    @Test
    @DisplayName("OPERATIONAL-TEST-5: Backend Lifecycle Transition Validation (CHECKED_IN / IN_QUEUE -> IN_PROGRESS)")
    void testBackendLifecycleTransitionValidation() {
        setAuthUser(providerA);

        ZoneId zone = ZoneId.of("Asia/Kolkata");
        OffsetDateTime now = OffsetDateTime.now(zone);

        Appointment apt = appointmentRepository.save(Appointment.builder()
                .clinic(clinicA).patient(patient1).provider(providerA)
                .scheduledStart(now).scheduledEnd(now.plusMinutes(30))
                .status(AppointmentStatus.CHECKED_IN).checkedInAt(now)
                .reason("Consultation")
                .build());

        // Valid transition CHECKED_IN -> IN_PROGRESS
        UpdateAppointmentStatusRequest reqValid = UpdateAppointmentStatusRequest.builder()
                .status(AppointmentStatus.IN_PROGRESS)
                .build();
        AppointmentResponse res = appointmentService.updateAppointmentStatus(providerA, apt.getId(), reqValid);
        assertEquals(AppointmentStatus.IN_PROGRESS, res.getStatus());

        // Invalid transition IN_PROGRESS -> CHECKED_IN (returns IllegalStateException)
        UpdateAppointmentStatusRequest reqInvalid = UpdateAppointmentStatusRequest.builder()
                .status(AppointmentStatus.CHECKED_IN)
                .build();
        assertThrows(IllegalStateException.class, () -> {
            appointmentService.updateAppointmentStatus(providerA, apt.getId(), reqInvalid);
        });
    }
}
