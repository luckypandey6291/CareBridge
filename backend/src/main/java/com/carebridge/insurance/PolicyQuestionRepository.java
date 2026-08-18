package com.carebridge.insurance;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface PolicyQuestionRepository extends JpaRepository<PolicyQuestion, UUID> {
    List<PolicyQuestion> findByDocumentIdOrderByAskedAtDesc(UUID documentId);
}
