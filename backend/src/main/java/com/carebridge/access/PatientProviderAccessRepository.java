package com.carebridge.access;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PatientProviderAccessRepository extends JpaRepository<PatientProviderAccess, UUID> {

    List<PatientProviderAccess> findByPatientUserId(UUID patientUserId);

    List<PatientProviderAccess> findByProviderUserId(UUID providerUserId);

    Optional<PatientProviderAccess> findByPatientUserIdAndProviderUserIdAndClinicIdAndStatus(
            UUID patientUserId, UUID providerUserId, UUID clinicId, AccessStatus status);

    boolean existsByPatientUserIdAndProviderUserIdAndStatus(
            UUID patientUserId, UUID providerUserId, AccessStatus status);
}
