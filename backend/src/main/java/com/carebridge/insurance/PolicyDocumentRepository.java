package com.carebridge.insurance;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PolicyDocumentRepository extends JpaRepository<PolicyDocument, UUID> {
    List<PolicyDocument> findByOwnerUserIdOrderByCreatedAtDesc(UUID ownerUserId);
    Optional<PolicyDocument> findByIdAndOwnerUserId(UUID id, UUID ownerUserId);
    long countByOwnerUserId(UUID ownerUserId);
}
