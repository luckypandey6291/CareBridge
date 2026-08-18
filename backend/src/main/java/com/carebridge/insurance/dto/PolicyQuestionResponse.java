package com.carebridge.insurance.dto;

import com.carebridge.insurance.PolicyQuestion;
import com.fasterxml.jackson.databind.ObjectMapper;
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
public class PolicyQuestionResponse {
    private UUID id;
    private String question;
    private Object answer;
    private UUID appointmentContextId;
    private OffsetDateTime askedAt;

    private static final ObjectMapper objectMapper = new ObjectMapper();

    public static PolicyQuestionResponse fromEntity(PolicyQuestion q) {
        if (q == null) return null;
        Object parsedAnswer = q.getAnswerJson();
        if (q.getAnswerJson() != null) {
            try {
                parsedAnswer = objectMapper.readValue(q.getAnswerJson(), Object.class);
            } catch (Exception e) {
                // fallback to raw string on parse error
                parsedAnswer = q.getAnswerJson();
            }
        }
        
        return PolicyQuestionResponse.builder()
                .id(q.getId())
                .question(q.getQuestion())
                .answer(parsedAnswer)
                .appointmentContextId(q.getAppointmentContextId())
                .askedAt(q.getAskedAt())
                .build();
    }
}
