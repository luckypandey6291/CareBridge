package com.carebridge.insurance.dto;

import com.carebridge.insurance.PolicyDocument;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PolicyDocumentResponse {
    private UUID id;
    private String originalFileName;
    private String contentType;
    private Long fileSizeBytes;
    private String processingStatus;
    private Integer pageCount;
    private String errorMessage;
    private OffsetDateTime uploadedAt;
    private OffsetDateTime processedAt;
    private OffsetDateTime createdAt;

    public static PolicyDocumentResponse fromEntity(PolicyDocument doc) {
        if (doc == null) return null;
        return PolicyDocumentResponse.builder()
                .id(doc.getId())
                .originalFileName(doc.getOriginalFileName())
                .contentType(doc.getContentType())
                .fileSizeBytes(doc.getFileSizeBytes())
                .processingStatus(doc.getProcessingStatus() != null ? doc.getProcessingStatus().name() : null)
                .pageCount(doc.getPageCount())
                .errorMessage(doc.getErrorMessage())
                .uploadedAt(doc.getUploadedAt())
                .processedAt(doc.getProcessedAt())
                .createdAt(doc.getCreatedAt())
                .build();
    }
}
