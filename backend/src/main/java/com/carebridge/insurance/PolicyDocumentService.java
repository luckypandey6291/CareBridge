package com.carebridge.insurance;

import com.carebridge.appointment.Appointment;
import com.carebridge.appointment.AppointmentRepository;
import com.carebridge.insurance.dto.AskQuestionRequest;
import com.carebridge.insurance.dto.PolicyDocumentResponse;
import com.carebridge.insurance.dto.PolicyQuestionResponse;
import com.carebridge.user.User;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.OffsetDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PolicyDocumentService {

    private final PolicyDocumentRepository policyDocumentRepository;
    private final PolicyQuestionRepository policyQuestionRepository;
    private final FileStorageService fileStorageService;
    private final AIServiceClient aiServiceClient;
    private final ObjectMapper objectMapper;
    private final JdbcTemplate jdbcTemplate;
    private final AppointmentRepository appointmentRepository;

    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
    private static final int MAX_POLICIES_PER_USER = 5;
    private static final String ALLOWED_CONTENT_TYPE = "application/pdf";

    public PolicyDocumentResponse uploadPolicy(User user, MultipartFile file) {
        if (file.isEmpty()) {
            throw new IllegalArgumentException("File is empty.");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException("File size exceeds 10MB limit.");
        }
        if (!ALLOWED_CONTENT_TYPE.equals(file.getContentType()) || 
            (file.getOriginalFilename() != null && !file.getOriginalFilename().toLowerCase().endsWith(".pdf"))) {
            throw new IllegalArgumentException("Only PDF files are allowed.");
        }

        try {
            byte[] firstBytes = new byte[5];
            int read = file.getInputStream().read(firstBytes);
            if (read < 5 || !new String(firstBytes).equals("%PDF-")) {
                throw new IllegalArgumentException("Invalid PDF file signature.");
            }
        } catch (IOException e) {
            throw new IllegalArgumentException("Failed to read file.", e);
        }

        if (policyDocumentRepository.countByOwnerUserId(user.getId()) >= MAX_POLICIES_PER_USER) {
            throw new IllegalStateException("Maximum limit of " + MAX_POLICIES_PER_USER + " policies per user reached.");
        }

        UUID documentId = UUID.randomUUID();
        String storagePath = fileStorageService.store(user.getId(), documentId, file);

        PolicyDocument doc = PolicyDocument.builder()
                .id(documentId)
                .ownerUserId(user.getId())
                .originalFileName(file.getOriginalFilename())
                .contentType(ALLOWED_CONTENT_TYPE)
                .fileSizeBytes(file.getSize())
                .storagePath(storagePath)
                .processingStatus(ProcessingStatus.UPLOADED)
                .build();

        doc = policyDocumentRepository.save(doc);

        // Trigger async processing
        final UUID finalDocId = doc.getId();
        new Thread(() -> processDocumentAsync(finalDocId)).start();

        return PolicyDocumentResponse.fromEntity(doc);
    }

    private void processDocumentAsync(UUID documentId) {
        PolicyDocument doc = policyDocumentRepository.findById(documentId).orElse(null);
        if (doc == null) return;

        try {
            doc.setProcessingStatus(ProcessingStatus.PROCESSING);
            policyDocumentRepository.save(doc);

            byte[] pdfBytes = fileStorageService.load(doc.getStoragePath());
            Map<String, Object> response = aiServiceClient.processDocument(pdfBytes, documentId.toString());

            if (response.containsKey("error")) {
                doc.setProcessingStatus(ProcessingStatus.FAILED);
                doc.setErrorMessage(String.valueOf(response.get("error")));
            } else {
                doc.setProcessingStatus(ProcessingStatus.READY);
                doc.setProcessedAt(OffsetDateTime.now());
                if (response.get("page_count") != null) {
                    doc.setPageCount(((Number) response.get("page_count")).intValue());
                }
                
                // Save analysis JSON to policy_analysis table
                String analysisJson = objectMapper.writeValueAsString(response.get("analysis"));
                String sql = "INSERT INTO policy_analysis (document_id, analysis_json, generated_at) VALUES (?, ?::jsonb, NOW()) ON CONFLICT (document_id) DO UPDATE SET analysis_json = EXCLUDED.analysis_json, generated_at = NOW()";
                jdbcTemplate.update(sql, documentId, analysisJson);
            }
        } catch (Exception e) {
            log.error("Error processing document", e);
            doc.setProcessingStatus(ProcessingStatus.FAILED);
            doc.setErrorMessage("Internal processing error: " + e.getMessage());
        } finally {
            policyDocumentRepository.save(doc);
        }
    }

    public List<PolicyDocumentResponse> getMyPolicies(User user) {
        return policyDocumentRepository.findByOwnerUserIdOrderByCreatedAtDesc(user.getId())
                .stream().map(PolicyDocumentResponse::fromEntity).collect(Collectors.toList());
    }

    public PolicyDocumentResponse getPolicy(User user, UUID policyId) {
        return PolicyDocumentResponse.fromEntity(verifyOwnership(user, policyId));
    }

    public Map<String, Object> getPolicyAnalysis(User user, UUID policyId) {
        verifyOwnership(user, policyId);
        
        String sql = "SELECT analysis_json FROM policy_analysis WHERE document_id = ?";
        try {
            String json = jdbcTemplate.queryForObject(sql, String.class, policyId);
            if (json != null) {
                return objectMapper.readValue(json, Map.class);
            }
            return Collections.emptyMap();
        } catch (Exception e) {
            return Collections.emptyMap(); // If table doesn't exist or no record
        }
    }

    public PolicyQuestionResponse askQuestion(User user, UUID policyId, AskQuestionRequest request) {
        verifyOwnership(user, policyId);

        String appointmentContext = null;
        if (request.getAppointmentId() != null) {
            Appointment appt = appointmentRepository.findById(request.getAppointmentId()).orElse(null);
            if (appt != null) {
                appointmentContext = "Appointment details: Reason='" + appt.getReason() + "', ScheduledStart=" + appt.getScheduledStart() + ", Status=" + appt.getStatus();
            }
        }

        Map<String, Object> response = aiServiceClient.askQuestion(policyId.toString(), request.getQuestion(), appointmentContext);
        
        String answerJson = "{}";
        try {
            answerJson = objectMapper.writeValueAsString(response);
        } catch (JsonProcessingException e) {
            log.error("Failed to parse AI response", e);
        }

        PolicyQuestion question = PolicyQuestion.builder()
                .documentId(policyId)
                .userId(user.getId())
                .question(request.getQuestion())
                .answerJson(answerJson)
                .appointmentContextId(request.getAppointmentId())
                .askedAt(OffsetDateTime.now())
                .build();

        question = policyQuestionRepository.save(question);
        return PolicyQuestionResponse.fromEntity(question);
    }

    public List<PolicyQuestionResponse> getQuestionHistory(User user, UUID policyId) {
        verifyOwnership(user, policyId);
        return policyQuestionRepository.findByDocumentIdOrderByAskedAtDesc(policyId)
                .stream().map(PolicyQuestionResponse::fromEntity).collect(Collectors.toList());
    }

    @Transactional
    public void deletePolicy(User user, UUID policyId) {
        PolicyDocument doc = verifyOwnership(user, policyId);
        
        // Delete file
        fileStorageService.delete(doc.getStoragePath());
        
        // Delete analysis directly (if we don't have entity cascade)
        jdbcTemplate.update("DELETE FROM policy_analysis WHERE document_id = ?", policyId);
        
        // Delete questions directly (since no cascade is explicitly configured in entity)
        jdbcTemplate.update("DELETE FROM policy_questions WHERE document_id = ?", policyId);
        
        // Delete policy chunks if any (assumed named policy_chunks based on prompt instructions)
        jdbcTemplate.update("DELETE FROM policy_chunks WHERE document_id = ?", policyId);
        
        policyDocumentRepository.delete(doc);
        log.info("Deleted policy {} for user {}", policyId, user.getId());
    }

    private PolicyDocument verifyOwnership(User user, UUID policyId) {
        return policyDocumentRepository.findByIdAndOwnerUserId(policyId, user.getId())
                .orElseThrow(() -> new SecurityException("Access denied: You do not own this policy document."));
    }

    public PolicyDocumentResponse reprocessPolicy(User user, UUID policyId) {
        PolicyDocument doc = verifyOwnership(user, policyId);
        doc.setProcessingStatus(ProcessingStatus.PROCESSING);
        doc.setErrorMessage(null);
        policyDocumentRepository.save(doc);

        final UUID docId = doc.getId();
        new Thread(() -> processDocumentAsync(docId)).start();

        return PolicyDocumentResponse.fromEntity(doc);
    }
}
