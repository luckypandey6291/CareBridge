package com.carebridge.insurance.web;

import com.carebridge.insurance.PolicyDocumentService;
import com.carebridge.insurance.dto.AskQuestionRequest;
import com.carebridge.insurance.dto.CoverageConcernResponse;
import com.carebridge.insurance.dto.PolicyDocumentResponse;
import com.carebridge.insurance.dto.PolicyQuestionResponse;
import com.carebridge.security.UserPrincipal;
import com.carebridge.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/insurance")
@RequiredArgsConstructor
public class InsurancePolicyController {

    private final PolicyDocumentService policyDocumentService;

    private User getAuthenticatedUser() {
        Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        if (principal instanceof UserPrincipal userPrincipal) {
            return userPrincipal.getUser();
        }
        throw new SecurityException("No authenticated user found.");
    }

    @PostMapping(value = "/policies", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<PolicyDocumentResponse> uploadPolicy(@RequestParam("file") MultipartFile file) {
        PolicyDocumentResponse response = policyDocumentService.uploadPolicy(getAuthenticatedUser(), file);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/policies")
    public ResponseEntity<List<PolicyDocumentResponse>> getMyPolicies() {
        return ResponseEntity.ok(policyDocumentService.getMyPolicies(getAuthenticatedUser()));
    }

    @GetMapping("/policies/{id}")
    public ResponseEntity<PolicyDocumentResponse> getPolicy(@PathVariable UUID id) {
        return ResponseEntity.ok(policyDocumentService.getPolicy(getAuthenticatedUser(), id));
    }

    @GetMapping("/policies/{id}/analysis")
    public ResponseEntity<Map<String, Object>> getPolicyAnalysis(@PathVariable UUID id) {
        return ResponseEntity.ok(policyDocumentService.getPolicyAnalysis(getAuthenticatedUser(), id));
    }

    @PostMapping("/policies/{id}/questions")
    public ResponseEntity<PolicyQuestionResponse> askQuestion(
            @PathVariable UUID id,
            @RequestBody AskQuestionRequest request) {
        User user = getAuthenticatedUser();
        return ResponseEntity.ok(policyDocumentService.askQuestion(user, id, request));
    }

    @GetMapping("/policies/{id}/questions")
    public ResponseEntity<List<PolicyQuestionResponse>> getQuestionHistory(@PathVariable UUID id) {
        return ResponseEntity.ok(policyDocumentService.getQuestionHistory(getAuthenticatedUser(), id));
    }

    @PostMapping("/policies/{id}/reprocess")
    public ResponseEntity<PolicyDocumentResponse> reprocessPolicy(@PathVariable UUID id) {
        PolicyDocumentResponse response = policyDocumentService.reprocessPolicy(getAuthenticatedUser(), id);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/policies/{id}")
    public ResponseEntity<Void> deletePolicy(@PathVariable UUID id) {
        policyDocumentService.deletePolicy(getAuthenticatedUser(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/appointments/{appointmentId}/coverage-concern")
    public ResponseEntity<CoverageConcernResponse> getAppointmentCoverageConcern(
            @PathVariable UUID appointmentId,
            @RequestParam(name = "policyId", required = false) UUID policyId) {
        CoverageConcernResponse response = policyDocumentService.getAppointmentCoverageConcern(getAuthenticatedUser(), appointmentId, policyId);
        return ResponseEntity.ok(response);
    }
}
