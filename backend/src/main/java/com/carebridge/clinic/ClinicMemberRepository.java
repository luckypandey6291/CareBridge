package com.carebridge.clinic;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ClinicMemberRepository extends JpaRepository<ClinicMember, UUID> {

    List<ClinicMember> findByUserId(UUID userId);

    List<ClinicMember> findByClinicId(UUID clinicId);

    List<ClinicMember> findByClinicIdAndStatus(UUID clinicId, ClinicMemberStatus status);

    Optional<ClinicMember> findByClinicIdAndUserId(UUID clinicId, UUID userId);

    boolean existsByClinicIdAndUserIdAndStatus(UUID clinicId, UUID userId, ClinicMemberStatus status);
}
