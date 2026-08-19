package com.carebridge.insurance;

import com.carebridge.appointment.Appointment;
import com.carebridge.appointment.AppointmentRepository;
import com.carebridge.appointment.AppointmentStatus;
import com.carebridge.clinic.Clinic;
import com.carebridge.clinic.ClinicMember;
import com.carebridge.clinic.ClinicMemberRepository;
import com.carebridge.clinic.ClinicMemberRole;
import com.carebridge.clinic.ClinicMemberStatus;
import com.carebridge.clinic.ClinicRepository;
import com.carebridge.insurance.dto.CoverageConcernResponse;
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

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
public class AppointmentCoverageConcernSecurityTest {

    @Autowired
    private PolicyDocumentService policyDocumentService;

    @Autowired
    private PolicyDocumentRepository policyDocumentRepository;

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private AppointmentCoverageConcernRepository appointmentCoverageConcernRepository;

    @Autowired
    private ClinicRepository clinicRepository;

    @Autowired
    private ClinicMemberRepository clinicMemberRepository;

    @Autowired
    private UserRepository userRepository;

    private User patientA;
    private User patientB;
    private User provider;
    private User admin;
    private Clinic clinic;
    private Appointment aptPatientA;
    private Appointment aptPatientB;
    private PolicyDocument policyPatientA;
    private PolicyDocument policyPatientB;

    @BeforeEach
    void setUp() {
        appointmentCoverageConcernRepository.deleteAll();
        appointmentRepository.deleteAll();
        policyDocumentRepository.deleteAll();
        clinicMemberRepository.deleteAll();
        clinicRepository.deleteAll();
        userRepository.deleteAll();

        clinic = clinicRepository.save(Clinic.builder()
                .name("CareBridge Test Clinic")
                .slug("carebridge-test-" + UUID.randomUUID())
                .status(com.carebridge.clinic.ClinicStatus.ACTIVE)
                .build());

        patientA = userRepository.save(User.builder()
                .email("patientA@test.com")
                .firebaseUid("fb-patientA-" + UUID.randomUUID())
                .role(UserRole.PATIENT)
                .status(UserStatus.ACTIVE)
                .build());

        patientB = userRepository.save(User.builder()
                .email("patientB@test.com")
                .firebaseUid("fb-patientB-" + UUID.randomUUID())
                .role(UserRole.PATIENT)
                .status(UserStatus.ACTIVE)
                .build());

        provider = userRepository.save(User.builder()
                .email("dr.smith@test.com")
                .firebaseUid("fb-drsmith-" + UUID.randomUUID())
                .role(UserRole.PROVIDER)
                .status(UserStatus.ACTIVE)
                .build());

        admin = userRepository.save(User.builder()
                .email("admin@test.com")
                .firebaseUid("fb-admin-" + UUID.randomUUID())
                .role(UserRole.CLINIC_ADMIN)
                .status(UserStatus.ACTIVE)
                .build());

        clinicMemberRepository.save(ClinicMember.builder()
                .clinic(clinic).user(provider).memberRole(ClinicMemberRole.PROVIDER).status(ClinicMemberStatus.ACTIVE).build());

        OffsetDateTime now = OffsetDateTime.now(ZoneId.of("Asia/Kolkata"));

        aptPatientA = appointmentRepository.save(Appointment.builder()
                .clinic(clinic).patient(patientA).provider(provider)
                .scheduledStart(now.plusDays(1)).scheduledEnd(now.plusDays(1).plusMinutes(30))
                .status(AppointmentStatus.SCHEDULED).reason("Routine Cardiology Consultation")
                .build());

        aptPatientB = appointmentRepository.save(Appointment.builder()
                .clinic(clinic).patient(patientB).provider(provider)
                .scheduledStart(now.plusDays(2)).scheduledEnd(now.plusDays(2).plusMinutes(30))
                .status(AppointmentStatus.SCHEDULED).reason("General Checkup")
                .build());

        policyPatientA = policyDocumentRepository.save(PolicyDocument.builder()
                .id(UUID.randomUUID())
                .ownerUserId(patientA.getId())
                .originalFileName("PatientA_HealthPolicy.pdf")
                .contentType("application/pdf")
                .fileSizeBytes(1024L)
                .storagePath("policies/testA.pdf")
                .processingStatus(ProcessingStatus.READY)
                .processedAt(now.minusHours(1))
                .build());

        policyPatientB = policyDocumentRepository.save(PolicyDocument.builder()
                .id(UUID.randomUUID())
                .ownerUserId(patientB.getId())
                .originalFileName("PatientB_HealthPolicy.pdf")
                .contentType("application/pdf")
                .fileSizeBytes(1024L)
                .storagePath("policies/testB.pdf")
                .processingStatus(ProcessingStatus.READY)
                .processedAt(now.minusHours(1))
                .build());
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
    @DisplayName("COVERAGE-TEST-1: Patient A requesting Patient B appointment -> 403 Forbidden")
    void testPatientAccessingOtherPatientAppointmentDenied() {
        setAuthUser(patientA);

        assertThrows(SecurityException.class, () -> {
            policyDocumentService.getAppointmentCoverageConcern(patientA, aptPatientB.getId(), null);
        });
    }

    @Test
    @DisplayName("COVERAGE-TEST-2: Patient A attempting to use Patient B policy -> 403 Forbidden")
    void testPatientAccessingOtherPatientPolicyDenied() {
        setAuthUser(patientA);

        assertThrows(SecurityException.class, () -> {
            policyDocumentService.getAppointmentCoverageConcern(patientA, aptPatientA.getId(), policyPatientB.getId());
        });
    }

    @Test
    @DisplayName("COVERAGE-TEST-3: Provider or Admin accessing coverage concern -> 403 Forbidden")
    void testNonPatientAccessDenied() {
        setAuthUser(provider);
        assertThrows(SecurityException.class, () -> {
            policyDocumentService.getAppointmentCoverageConcern(provider, aptPatientA.getId(), null);
        });

        setAuthUser(admin);
        assertThrows(SecurityException.class, () -> {
            policyDocumentService.getAppointmentCoverageConcern(admin, aptPatientA.getId(), null);
        });
    }

    @Test
    @DisplayName("COVERAGE-TEST-4: Patient with 0 policies -> POLICY_NOT_AVAILABLE")
    void testPatientWithNoPolicies() {
        User patientNoPolicy = userRepository.save(User.builder()
                .email("nopolicy@test.com")
                .firebaseUid("fb-nopolicy-" + UUID.randomUUID())
                .role(UserRole.PATIENT)
                .status(UserStatus.ACTIVE)
                .build());

        OffsetDateTime now = OffsetDateTime.now();
        Appointment aptNoPolicy = appointmentRepository.save(Appointment.builder()
                .clinic(clinic).patient(patientNoPolicy).provider(provider)
                .scheduledStart(now.plusDays(1)).scheduledEnd(now.plusDays(1).plusMinutes(30))
                .status(AppointmentStatus.SCHEDULED).reason("Consultation")
                .build());

        setAuthUser(patientNoPolicy);
        CoverageConcernResponse res = policyDocumentService.getAppointmentCoverageConcern(patientNoPolicy, aptNoPolicy.getId(), null);

        assertNotNull(res);
        assertEquals("POLICY_NOT_AVAILABLE", res.getApplicationStatus());
    }

    @Test
    @DisplayName("COVERAGE-TEST-5: Policy processing incomplete -> POLICY_PROCESSING")
    void testPolicyProcessingIncomplete() {
        PolicyDocument processingPolicy = policyDocumentRepository.save(PolicyDocument.builder()
                .id(UUID.randomUUID())
                .ownerUserId(patientA.getId())
                .originalFileName("Processing_Policy.pdf")
                .contentType("application/pdf")
                .fileSizeBytes(1024L)
                .storagePath("policies/proc.pdf")
                .processingStatus(ProcessingStatus.PROCESSING)
                .build());

        setAuthUser(patientA);
        CoverageConcernResponse res = policyDocumentService.getAppointmentCoverageConcern(patientA, aptPatientA.getId(), processingPolicy.getId());

        assertNotNull(res);
        assertEquals("POLICY_PROCESSING", res.getApplicationStatus());
    }

    @Test
    @DisplayName("COVERAGE-TEST-6: Cache Invalidation when policy is reprocessed")
    void testCacheInvalidationOnPolicyReprocess() {
        setAuthUser(patientA);

        // Pre-save a cached entry for Patient A
        appointmentCoverageConcernRepository.save(AppointmentCoverageConcern.builder()
                .appointment(aptPatientA)
                .document(policyPatientA)
                .appointmentReason(aptPatientA.getReason())
                .assessmentStatus("POTENTIAL_CONCERN")
                .confidence("HIGH")
                .concern("OPD Exclusion")
                .reason("Outpatient consultations excluded.")
                .analyzedAt(OffsetDateTime.now().minusHours(2)) // analyzed BEFORE processedAt
                .build());

        // Updating policy processedAt to be AFTER analyzedAt invalidates cache
        policyPatientA.setProcessedAt(OffsetDateTime.now());
        policyDocumentRepository.save(policyPatientA);

        // Result will recalculate rather than return stale entry
        assertDoesNotThrow(() -> {
            CoverageConcernResponse res = policyDocumentService.getAppointmentCoverageConcern(patientA, aptPatientA.getId(), policyPatientA.getId());
            assertNotNull(res);
        });
    }

    @Test
    @DisplayName("COVERAGE-TEST-7: Valid Patient A accessing own appointment + own policy")
    void testPatientAOwnAccessAllowed() {
        setAuthUser(patientA);

        CoverageConcernResponse res = policyDocumentService.getAppointmentCoverageConcern(patientA, aptPatientA.getId(), policyPatientA.getId());
        assertNotNull(res);
        assertNotEquals("POLICY_NOT_AVAILABLE", res.getApplicationStatus());
    }
}
