package com.carebridge.insurance;

import com.carebridge.appointment.Appointment;
import com.carebridge.appointment.AppointmentRepository;
import com.carebridge.insurance.dto.AskQuestionRequest;
import com.carebridge.insurance.dto.CoverageConcernResponse;
import com.carebridge.insurance.dto.PolicyDocumentResponse;
import com.carebridge.insurance.dto.PolicyQuestionResponse;
import com.carebridge.user.User;
import com.carebridge.user.UserRole;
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
    private final AppointmentCoverageConcernRepository appointmentCoverageConcernRepository;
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
                .contentType(file.getContentType())
                .fileSizeBytes(file.getSize())
                .storagePath(storagePath)
                .processingStatus(ProcessingStatus.UPLOADED)
                .uploadedAt(OffsetDateTime.now())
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
        } catch (Exception e) {
            log.warn("No analysis found for policy {}", policyId);
        }
        return Collections.emptyMap();
    }

    public PolicyQuestionResponse askQuestion(User user, UUID policyId, AskQuestionRequest request) {
        PolicyDocument doc = verifyOwnership(user, policyId);
        
        if (doc.getProcessingStatus() != ProcessingStatus.READY) {
            throw new IllegalStateException("Policy document is not ready for Q&A. Current status: " + doc.getProcessingStatus());
        }

        String appointmentContext = null;
        if (request.getAppointmentId() != null) {
            Appointment apt = appointmentRepository.findById(request.getAppointmentId()).orElse(null);
            if (apt != null) {
                appointmentContext = "Appointment Reason: " + apt.getReason() + " | Date: " + apt.getScheduledStart();
            }
        }

        Map<String, Object> aiResponse = aiServiceClient.askQuestion(policyId.toString(), request.getQuestion(), appointmentContext);
        
        String answerJson;
        try {
            answerJson = objectMapper.writeValueAsString(aiResponse);
        } catch (JsonProcessingException e) {
            answerJson = "{\"answer\": \"Failed to process AI response.\"}";
        }

        PolicyQuestion questionEntity = PolicyQuestion.builder()
                .documentId(policyId)
                .userId(user.getId())
                .question(request.getQuestion())
                .answerJson(answerJson)
                .appointmentContextId(request.getAppointmentId())
                .askedAt(OffsetDateTime.now())
                .build();

        questionEntity = policyQuestionRepository.save(questionEntity);
        return PolicyQuestionResponse.fromEntity(questionEntity);
    }

    public List<PolicyQuestionResponse> getQuestionHistory(User user, UUID policyId) {
        verifyOwnership(user, policyId);
        return policyQuestionRepository.findByDocumentIdOrderByAskedAtDesc(policyId)
                .stream().map(PolicyQuestionResponse::fromEntity).collect(Collectors.toList());
    }

    @Transactional
    public CoverageConcernResponse getAppointmentCoverageConcern(User currentUser, UUID appointmentId, UUID preferredPolicyId) {
        // Access Boundary: Enforce PATIENT role & appointment ownership
        if (currentUser.getRole() != UserRole.PATIENT) {
            throw new SecurityException("Access Denied: Appointment coverage analysis is available to patients only.");
        }

        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new IllegalArgumentException("Appointment not found: " + appointmentId));

        if (!appointment.getPatient().getId().equals(currentUser.getId())) {
            throw new SecurityException("Access Denied: You do not own this appointment.");
        }

        // Fetch patient's policies
        List<PolicyDocument> myPolicies = policyDocumentRepository.findByOwnerUserIdOrderByCreatedAtDesc(currentUser.getId());
        if (myPolicies.isEmpty()) {
            return CoverageConcernResponse.builder()
                    .applicationStatus("POLICY_NOT_AVAILABLE")
                    .reason("Upload an insurance policy to check appointment coverage.")
                    .build();
        }

        // Handle policy selection
        PolicyDocument selectedPolicy;
        if (preferredPolicyId != null) {
            selectedPolicy = myPolicies.stream()
                    .filter(p -> p.getId().equals(preferredPolicyId))
                    .findFirst()
                    .orElseThrow(() -> new SecurityException("Access Denied: You do not own the selected policy."));
        } else if (myPolicies.size() == 1) {
            selectedPolicy = myPolicies.get(0);
        } else {
            return CoverageConcernResponse.builder()
                    .applicationStatus("SELECT_POLICY_REQUIRED")
                    .availablePolicies(myPolicies.stream().map(PolicyDocumentResponse::fromEntity).collect(Collectors.toList()))
                    .build();
        }

        // Check if policy is READY for analysis
        if (selectedPolicy.getProcessingStatus() != ProcessingStatus.READY) {
            return CoverageConcernResponse.builder()
                    .applicationStatus("POLICY_PROCESSING")
                    .selectedPolicyId(selectedPolicy.getId())
                    .selectedPolicyName(selectedPolicy.getOriginalFileName())
                    .reason("Your policy is still being analyzed. Coverage checking will be available once processing is complete.")
                    .build();
        }

        // Cache Invalidation Check
        Optional<AppointmentCoverageConcern> cachedOpt = appointmentCoverageConcernRepository.findByAppointmentIdAndDocumentId(appointment.getId(), selectedPolicy.getId());
        if (cachedOpt.isPresent()) {
            AppointmentCoverageConcern cached = cachedOpt.get();
            boolean policyNotReprocessed = selectedPolicy.getProcessedAt() != null && cached.getAnalyzedAt().isAfter(selectedPolicy.getProcessedAt());
            boolean appointmentReasonMatches = cached.getAppointmentReason() != null && cached.getAppointmentReason().equals(appointment.getReason());

            if (policyNotReprocessed && appointmentReasonMatches) {
                log.info("Reusing valid cached coverage concern for appointment {} and document {}", appointmentId, selectedPolicy.getId());
                return CoverageConcernResponse.fromEntity(cached, PolicyDocumentResponse.fromEntity(selectedPolicy));
            } else {
                log.info("Stale coverage concern detected for appointment {}. Recalculating...", appointmentId);
            }
        }

        // Call FastAPI AI Service
        Map<String, Object> appointmentContext = new HashMap<>();
        appointmentContext.put("type", "CONSULTATION");
        appointmentContext.put("reason", appointment.getReason() != null ? appointment.getReason() : "General Consultation");

        Map<String, Object> aiResult = aiServiceClient.analyzeAppointmentCoverage(selectedPolicy.getId().toString(), appointmentContext);

        String assessmentStatus = String.valueOf(aiResult.getOrDefault("status", "INSUFFICIENT_EVIDENCE"));
        String confidence = String.valueOf(aiResult.getOrDefault("confidence", "LOW"));
        String concern = String.valueOf(aiResult.getOrDefault("concern", ""));
        String reasonStr = String.valueOf(aiResult.getOrDefault("reason", ""));
        String disclaimer = String.valueOf(aiResult.getOrDefault("disclaimer", "This is an AI interpretation of your uploaded policy document and does not constitute official insurance advice or guarantee of claim approval."));

        String sourcesJson = null;
        String warningsJson = null;
        try {
            if (aiResult.get("sources") != null) {
                sourcesJson = objectMapper.writeValueAsString(aiResult.get("sources"));
            }
            if (aiResult.get("warnings") != null) {
                warningsJson = objectMapper.writeValueAsString(aiResult.get("warnings"));
            }
        } catch (JsonProcessingException e) {
            log.warn("Error serializing sources/warnings JSON", e);
        }

        // Save or Update in database
        AppointmentCoverageConcern entity = cachedOpt.orElseGet(() -> AppointmentCoverageConcern.builder()
                .appointment(appointment)
                .document(selectedPolicy)
                .build());

        entity.setAppointmentReason(appointment.getReason());
        entity.setAssessmentStatus(assessmentStatus);
        entity.setConfidence(confidence);
        entity.setConcern(concern);
        entity.setReason(reasonStr);
        entity.setSourcesJson(sourcesJson);
        entity.setWarningsJson(warningsJson);
        entity.setDisclaimer(disclaimer);
        entity.setAnalyzedAt(OffsetDateTime.now());

        entity = appointmentCoverageConcernRepository.save(entity);

        return CoverageConcernResponse.fromEntity(entity, PolicyDocumentResponse.fromEntity(selectedPolicy));
    }

    @Transactional
    public void deletePolicy(User user, UUID policyId) {
        PolicyDocument doc = verifyOwnership(user, policyId);
        
        // Delete file
        fileStorageService.delete(doc.getStoragePath());
        
        // Delete analysis directly
        jdbcTemplate.update("DELETE FROM policy_analysis WHERE document_id = ?", policyId);
        jdbcTemplate.update("DELETE FROM policy_questions WHERE document_id = ?", policyId);
        jdbcTemplate.update("DELETE FROM policy_chunks WHERE document_id = ?", policyId);
        appointmentCoverageConcernRepository.deleteByDocumentId(policyId);
        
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
