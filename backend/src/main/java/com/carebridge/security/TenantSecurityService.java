package com.carebridge.security;

import com.carebridge.access.AccessStatus;
import com.carebridge.access.PatientProviderAccessRepository;
import com.carebridge.clinic.ClinicMemberRepository;
import com.carebridge.clinic.ClinicMemberStatus;
import com.carebridge.user.UserRole;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service("tenantSecurity")
public class TenantSecurityService {

    private final ClinicMemberRepository clinicMemberRepository;
    private final PatientProviderAccessRepository patientProviderAccessRepository;

    public TenantSecurityService(ClinicMemberRepository clinicMemberRepository,
                                 PatientProviderAccessRepository patientProviderAccessRepository) {
        this.clinicMemberRepository = clinicMemberRepository;
        this.patientProviderAccessRepository = patientProviderAccessRepository;
    }

    public boolean hasClinicAccess(UUID clinicId) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal principal)) {
            return false;
        }

        UUID userId = principal.getId();
        return clinicMemberRepository.existsByClinicIdAndUserIdAndStatus(
                clinicId, userId, ClinicMemberStatus.ACTIVE);
    }

    public boolean hasPatientAccess(UUID patientUserId) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal principal)) {
            return false;
        }

        UUID authenticatedUserId = principal.getId();

        // 1. A patient can always access their own data
        if (authenticatedUserId.equals(patientUserId)) {
            return true;
        }

        // 2. A provider can access patient data ONLY if active PatientProviderAccess exists
        if (principal.getRole() == UserRole.PROVIDER) {
            return patientProviderAccessRepository.existsByPatientUserIdAndProviderUserIdAndStatus(
                    patientUserId, authenticatedUserId, AccessStatus.ACTIVE);
        }

        return false;
    }
}
