package com.carebridge.appointment;

import com.carebridge.appointment.dto.*;
import com.carebridge.clinic.*;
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

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
public class FollowUpTrackingTest {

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

    @BeforeEach
    public void setUp() {
        appointmentRepository.deleteAll();

        // 1. Clinics
        clinicA = clinicRepository.save(Clinic.builder().name("CareBridge Clinic A").slug("clinic-a").status(ClinicStatus.ACTIVE).build());
        clinicB = clinicRepository.save(Clinic.builder().name("CareBridge Clinic B").slug("clinic-b").status(ClinicStatus.ACTIVE).build());

        // 2. Patients
        patientA = userRepository.save(User.builder().firebaseUid("uid-test-patient-a").email("patientA@carebridge.test").role(UserRole.PATIENT).status(UserStatus.ACTIVE).build());
        patientB = userRepository.save(User.builder().firebaseUid("uid-test-patient-b").email("patientB@carebridge.test").role(UserRole.PATIENT).status(UserStatus.ACTIVE).build());

        // 3. Providers
        providerA = userRepository.save(User.builder().firebaseUid("uid-test-provider-a").email("providerA@carebridge.test").role(UserRole.PROVIDER).status(UserStatus.ACTIVE).build());
        providerB = userRepository.save(User.builder().firebaseUid("uid-test-provider-b").email("providerB@carebridge.test").role(UserRole.PROVIDER).status(UserStatus.ACTIVE).build());

        clinicMemberRepository.save(ClinicMember.builder().clinic(clinicA).user(providerA).memberRole(ClinicMemberRole.PROVIDER).status(ClinicMemberStatus.ACTIVE).build());
        clinicMemberRepository.save(ClinicMember.builder().clinic(clinicB).user(providerB).memberRole(ClinicMemberRole.PROVIDER).status(ClinicMemberStatus.ACTIVE).build());

        // 4. Admin
        adminA = userRepository.save(User.builder().firebaseUid("uid-test-admin-a").email("adminA@carebridge.test").role(UserRole.CLINIC_ADMIN).status(UserStatus.ACTIVE).build());
        clinicMemberRepository.save(ClinicMember.builder().clinic(clinicA).user(adminA).memberRole(ClinicMemberRole.CLINIC_ADMIN).status(ClinicMemberStatus.ACTIVE).build());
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

    private Appointment createCompletedVisit(User patient, User provider, Clinic clinic, OffsetDateTime start) {
        Appointment apt = appointmentRepository.save(Appointment.builder()
                .clinic(clinic)
                .patient(patient)
                .provider(provider)
                .scheduledStart(start)
                .scheduledEnd(start.plusMinutes(30))
                .status(AppointmentStatus.COMPLETED)
                .completedAt(start.plusMinutes(25))
                .reason("Routine Consultation")
                .build());
        return apt;
    }

    @Test
    @DisplayName("TEST 1: Provider completes visit with followUpRequired = false -> FollowUpStatus NOT_REQUIRED")
    public void test1_FollowUpNotRequired() {
        setAuthUser(providerA);
        Appointment apt = createCompletedVisit(patientA, providerA, clinicA, OffsetDateTime.now().minusDays(1));

        UpdateAppointmentStatusRequest req = UpdateAppointmentStatusRequest.builder()
                .status(AppointmentStatus.COMPLETED)
                .followUpRequired(false)
                .build();

        AppointmentResponse res = appointmentService.updateAppointmentStatus(providerA, apt.getId(), req);

        assertEquals(AppointmentStatus.COMPLETED, res.getStatus());
        assertFalse(res.getFollowUpRequired());
        assertNull(res.getFollowUpDueDate());
        assertEquals(FollowUpStatus.NOT_REQUIRED, res.getFollowUpStatus());
    }

    @Test
    @DisplayName("TEST 2: Provider completes visit with followUpRequired = true, due in 14 days, no future appointment -> FollowUpStatus PENDING")
    public void test2_FollowUpPending() {
        setAuthUser(providerA);
        Appointment apt = createCompletedVisit(patientA, providerA, clinicA, OffsetDateTime.now().minusDays(1));

        LocalDate dueDate = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(14);
        UpdateAppointmentStatusRequest req = UpdateAppointmentStatusRequest.builder()
                .status(AppointmentStatus.COMPLETED)
                .followUpRequired(true)
                .followUpDueDate(dueDate)
                .followUpNote("Follow-up consultation after lab test")
                .build();

        AppointmentResponse res = appointmentService.updateAppointmentStatus(providerA, apt.getId(), req);

        assertTrue(res.getFollowUpRequired());
        assertEquals(dueDate, res.getFollowUpDueDate());
        assertEquals("Follow-up consultation after lab test", res.getFollowUpNote());
        assertEquals(FollowUpStatus.PENDING, res.getFollowUpStatus());
    }

    @Test
    @DisplayName("TEST 3 / TEST H: Provider schedules follow-up linked via parent_appointment_id -> FollowUpStatus SCHEDULED")
    public void test3_FollowUpScheduled() {
        setAuthUser(providerA);
        Appointment original = createCompletedVisit(patientA, providerA, clinicA, OffsetDateTime.now().minusDays(2));

        LocalDate dueDate = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(7);
        appointmentService.updateFollowUp(providerA, original.getId(), UpdateAppointmentStatusRequest.builder()
                .followUpRequired(true)
                .followUpDueDate(dueDate)
                .build());

        // Create follow-up appointment passing parentAppointmentId
        OffsetDateTime futureStart = OffsetDateTime.now().plusDays(5);
        CreateAppointmentRequest createReq = CreateAppointmentRequest.builder()
                .clinicId(clinicA.getId())
                .patientUserId(patientA.getId())
                .providerUserId(providerA.getId())
                .scheduledStart(futureStart)
                .scheduledEnd(futureStart.plusMinutes(30))
                .reason("Follow-up Consultation")
                .parentAppointmentId(original.getId())
                .build();

        AppointmentResponse followUpRes = appointmentService.createAppointment(providerA, createReq);

        assertNotNull(followUpRes.getId());
        assertEquals(original.getId(), followUpRes.getParentAppointmentId());

        // Verify status on original appointment is now SCHEDULED
        AppointmentResponse updatedOriginal = appointmentService.getAppointment(providerA, original.getId());
        assertEquals(FollowUpStatus.SCHEDULED, updatedOriginal.getFollowUpStatus());
    }

    @Test
    @DisplayName("TEST 4: Follow-up due date is in the past without future appointment -> FollowUpStatus OVERDUE")
    public void test4_FollowUpOverdue() {
        setAuthUser(providerA);
        Appointment apt = createCompletedVisit(patientA, providerA, clinicA, OffsetDateTime.now().minusDays(10));

        LocalDate pastDueDate = LocalDate.now(ZoneId.of("Asia/Kolkata")).minusDays(2);
        // Temporarily bypass completed date check for overdue test simulation
        apt.setFollowUpRequired(true);
        apt.setFollowUpDueDate(pastDueDate);
        appointmentRepository.save(apt);

        AppointmentResponse res = appointmentService.getAppointment(providerA, apt.getId());
        assertEquals(FollowUpStatus.OVERDUE, res.getFollowUpStatus());
    }

    @Test
    @DisplayName("TEST 5: Patient views health history -> receives only own completed visits")
    public void test5_PatientViewsHealthHistory() {
        setAuthUser(providerA);
        createCompletedVisit(patientA, providerA, clinicA, OffsetDateTime.now().minusDays(5));
        createCompletedVisit(patientB, providerA, clinicA, OffsetDateTime.now().minusDays(3));

        setAuthUser(patientA);
        List<AppointmentResponse> history = appointmentService.getPatientVisitHistory(patientA);

        assertEquals(1, history.size());
        assertEquals(patientA.getId(), history.get(0).getPatientUserId());
    }

    @Test
    @DisplayName("TEST A / Guardrail 1: Patient A attempts to use Patient B's parentAppointmentId -> 403 / SecurityException")
    public void testA_SecurityParentAppointmentBelongsToDifferentPatient() {
        setAuthUser(providerA);
        // Original visit belongs to Patient B
        Appointment originalB = createCompletedVisit(patientB, providerA, clinicA, OffsetDateTime.now().minusDays(1));
        appointmentService.updateFollowUp(providerA, originalB.getId(), UpdateAppointmentStatusRequest.builder()
                .followUpRequired(true)
                .followUpDueDate(LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(7))
                .build());

        // Patient A attempts to book follow-up linked to Patient B's appointment
        setAuthUser(patientA);
        OffsetDateTime futureStart = OffsetDateTime.now().plusDays(3);
        CreateAppointmentRequest req = CreateAppointmentRequest.builder()
                .clinicId(clinicA.getId())
                .providerUserId(providerA.getId())
                .scheduledStart(futureStart)
                .scheduledEnd(futureStart.plusMinutes(30))
                .reason("Malicious Follow-up")
                .parentAppointmentId(originalB.getId())
                .build();

        assertThrows(SecurityException.class, () -> {
            appointmentService.createAppointment(patientA, req);
        });
    }

    @Test
    @DisplayName("TEST B / Guardrail 9: Provider from Clinic B attempts to update follow-up for Clinic A visit -> SecurityException")
    public void testB_SecurityProviderFromDifferentClinic() {
        setAuthUser(providerA);
        Appointment aptA = createCompletedVisit(patientA, providerA, clinicA, OffsetDateTime.now().minusDays(1));

        setAuthUser(providerB);
        UpdateAppointmentStatusRequest req = UpdateAppointmentStatusRequest.builder()
                .followUpRequired(true)
                .followUpDueDate(LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(7))
                .build();

        assertThrows(SecurityException.class, () -> {
            appointmentService.updateFollowUp(providerB, aptA.getId(), req);
        });
    }

    @Test
    @DisplayName("TEST C / Guardrail 9: Patient attempts to update followUpRequired -> SecurityException")
    public void testC_PatientCannotUpdateFollowUp() {
        setAuthUser(providerA);
        Appointment aptA = createCompletedVisit(patientA, providerA, clinicA, OffsetDateTime.now().minusDays(1));

        setAuthUser(patientA);
        UpdateAppointmentStatusRequest req = UpdateAppointmentStatusRequest.builder()
                .followUpRequired(true)
                .followUpDueDate(LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(7))
                .build();

        assertThrows(SecurityException.class, () -> {
            appointmentService.updateFollowUp(patientA, aptA.getId(), req);
        });
    }

    @Test
    @DisplayName("TEST D / Guardrail 2: followUpRequired = true without due date -> IllegalArgumentException")
    public void testD_FollowUpRequiredWithoutDueDate() {
        setAuthUser(providerA);
        Appointment aptA = createCompletedVisit(patientA, providerA, clinicA, OffsetDateTime.now().minusDays(1));

        UpdateAppointmentStatusRequest req = UpdateAppointmentStatusRequest.builder()
                .followUpRequired(true)
                .followUpDueDate(null)
                .followUpDays(null)
                .build();

        assertThrows(IllegalArgumentException.class, () -> {
            appointmentService.updateFollowUp(providerA, aptA.getId(), req);
        });
    }

    @Test
    @DisplayName("TEST E / Guardrail 2: followUpRequired = false clears due date and note")
    public void testE_FollowUpNotRequiredClearsDueDateAndNote() {
        setAuthUser(providerA);
        Appointment aptA = createCompletedVisit(patientA, providerA, clinicA, OffsetDateTime.now().minusDays(1));

        UpdateAppointmentStatusRequest req = UpdateAppointmentStatusRequest.builder()
                .followUpRequired(false)
                .followUpDueDate(LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(7))
                .followUpNote("Some note")
                .build();

        AppointmentResponse res = appointmentService.updateFollowUp(providerA, aptA.getId(), req);

        assertFalse(res.getFollowUpRequired());
        assertNull(res.getFollowUpDueDate());
        assertNull(res.getFollowUpNote());
        assertEquals(FollowUpStatus.NOT_REQUIRED, res.getFollowUpStatus());
    }

    @Test
    @DisplayName("TEST F / Guardrail 4: Follow-up due date earlier than completed visit date -> IllegalArgumentException")
    public void testF_DueDateEarlierThanVisitDate() {
        setAuthUser(providerA);
        OffsetDateTime visitTime = OffsetDateTime.now(ZoneId.of("Asia/Kolkata")).minusDays(2);
        Appointment aptA = createCompletedVisit(patientA, providerA, clinicA, visitTime);

        LocalDate invalidDueDate = visitTime.toLocalDate().minusDays(1);
        UpdateAppointmentStatusRequest req = UpdateAppointmentStatusRequest.builder()
                .followUpRequired(true)
                .followUpDueDate(invalidDueDate)
                .build();

        assertThrows(IllegalArgumentException.class, () -> {
            appointmentService.updateFollowUp(providerA, aptA.getId(), req);
        });
    }

    @Test
    @DisplayName("TEST G / Guardrail 6: Unrelated future appointment exists -> NOT classified as follow-up")
    public void testG_UnrelatedFutureAppointmentNotClassifiedAsFollowUp() {
        setAuthUser(providerA);
        Appointment original = createCompletedVisit(patientA, providerA, clinicA, OffsetDateTime.now().minusDays(2));
        appointmentService.updateFollowUp(providerA, original.getId(), UpdateAppointmentStatusRequest.builder()
                .followUpRequired(true)
                .followUpDueDate(LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(7))
                .build());

        // Create an unrelated future appointment (no parentAppointmentId)
        OffsetDateTime futureStart = OffsetDateTime.now().plusDays(3);
        CreateAppointmentRequest unrelatedReq = CreateAppointmentRequest.builder()
                .clinicId(clinicA.getId())
                .patientUserId(patientA.getId())
                .providerUserId(providerA.getId())
                .scheduledStart(futureStart)
                .scheduledEnd(futureStart.plusMinutes(30))
                .reason("Unrelated Visit")
                .parentAppointmentId(null)
                .build();

        appointmentService.createAppointment(providerA, unrelatedReq);

        // Original appointment followUpStatus should remain PENDING (Guardrail #6)
        AppointmentResponse res = appointmentService.getAppointment(providerA, original.getId());
        assertEquals(FollowUpStatus.PENDING, res.getFollowUpStatus());
    }
}
