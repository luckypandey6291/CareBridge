package com.carebridge.insurance.dto;

import com.carebridge.insurance.AppointmentCoverageConcern;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CoverageConcernResponse {

    private String applicationStatus; // POLICY_NOT_AVAILABLE, SELECT_POLICY_REQUIRED, POLICY_PROCESSING, POLICY_READY
    private String assessmentStatus;  // NO_CONCERN, POTENTIAL_CONCERN, INSUFFICIENT_EVIDENCE
    private String confidence;        // HIGH, MEDIUM, LOW
    private String concern;
    private String reason;
    private List<Object> sources;
    private List<String> warnings;
    private String disclaimer;
    private List<PolicyDocumentResponse> availablePolicies;
    private UUID selectedPolicyId;
    private String selectedPolicyName;
    private OffsetDateTime analyzedAt;

    private static final ObjectMapper objectMapper = new ObjectMapper();

    public static CoverageConcernResponse fromEntity(AppointmentCoverageConcern entity, PolicyDocumentResponse selectedPolicy) {
        List<Object> parsedSources = Collections.emptyList();
        List<String> parsedWarnings = Collections.emptyList();

        try {
            if (entity.getSourcesJson() != null && !entity.getSourcesJson().isEmpty()) {
                parsedSources = objectMapper.readValue(entity.getSourcesJson(), List.class);
            }
            if (entity.getWarningsJson() != null && !entity.getWarningsJson().isEmpty()) {
                parsedWarnings = objectMapper.readValue(entity.getWarningsJson(), List.class);
            }
        } catch (Exception ignored) {}

        return CoverageConcernResponse.builder()
                .applicationStatus("POLICY_READY")
                .assessmentStatus(entity.getAssessmentStatus())
                .confidence(entity.getConfidence())
                .concern(entity.getConcern())
                .reason(entity.getReason())
                .sources(parsedSources)
                .warnings(parsedWarnings)
                .disclaimer(entity.getDisclaimer())
                .selectedPolicyId(selectedPolicy != null ? selectedPolicy.getId() : null)
                .selectedPolicyName(selectedPolicy != null ? selectedPolicy.getOriginalFileName() : null)
                .analyzedAt(entity.getAnalyzedAt())
                .build();
    }
}
