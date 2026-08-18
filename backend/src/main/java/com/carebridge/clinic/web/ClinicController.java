package com.carebridge.clinic.web;

import com.carebridge.clinic.*;
import com.carebridge.clinic.dto.ClinicResponse;
import com.carebridge.clinic.dto.ProviderResponse;
import com.carebridge.user.User;
import com.carebridge.user.UserRepository;
import com.carebridge.user.UserRole;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/clinics")
@RequiredArgsConstructor
public class ClinicController {

    private final ClinicRepository clinicRepository;
    private final ClinicMemberRepository clinicMemberRepository;
    private final UserRepository userRepository;

    @GetMapping
    public ResponseEntity<List<ClinicResponse>> getActiveClinics() {
        List<ClinicResponse> clinics = clinicRepository.findAll().stream()
                .filter(c -> c.getStatus() == ClinicStatus.ACTIVE)
                .map(ClinicResponse::fromEntity)
                .collect(Collectors.toList());
        return ResponseEntity.ok(clinics);
    }

    @GetMapping("/{clinicId}/providers")
    public ResponseEntity<List<ProviderResponse>> getClinicProviders(@PathVariable UUID clinicId) {
        List<ClinicMember> members = clinicMemberRepository.findByClinicId(clinicId);
        List<ProviderResponse> providers = members.stream()
                .filter(m -> m.getStatus() == ClinicMemberStatus.ACTIVE &&
                        (m.getMemberRole() == ClinicMemberRole.PROVIDER || m.getMemberRole() == ClinicMemberRole.CLINIC_ADMIN))
                .map(m -> ProviderResponse.fromUser(m.getUser(), clinicId))
                .collect(Collectors.toList());

        // Fallback: If no clinic members found, fetch users with PROVIDER role
        if (providers.isEmpty()) {
            providers = userRepository.findByRole(UserRole.PROVIDER).stream()
                    .map(u -> ProviderResponse.fromUser(u, clinicId))
                    .collect(Collectors.toList());
        }

        return ResponseEntity.ok(providers);
    }
}
