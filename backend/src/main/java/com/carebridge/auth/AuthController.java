package com.carebridge.auth;

import com.carebridge.clinic.ClinicMember;
import com.carebridge.clinic.ClinicMemberRepository;
import com.carebridge.security.UserPrincipal;
import com.carebridge.user.User;
import com.carebridge.user.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api")
public class AuthController {

    private final UserRepository userRepository;
    private final ClinicMemberRepository clinicMemberRepository;

    public AuthController(UserRepository userRepository, ClinicMemberRepository clinicMemberRepository) {
        this.userRepository = userRepository;
        this.clinicMemberRepository = clinicMemberRepository;
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponseDto> getCurrentUser(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) {
            return ResponseEntity.status(401).build();
        }

        User user = principal.getUser();
        List<ClinicMember> memberships = clinicMemberRepository.findByUserId(user.getId());

        List<UserResponseDto.ClinicMembershipDto> membershipDtos = memberships.stream()
                .map(m -> UserResponseDto.ClinicMembershipDto.builder()
                        .clinicId(m.getClinic().getId())
                        .clinicName(m.getClinic().getName())
                        .clinicSlug(m.getClinic().getSlug())
                        .memberRole(m.getMemberRole().name())
                        .build())
                .toList();

        UserResponseDto response = UserResponseDto.builder()
                .id(user.getId())
                .firebaseUid(user.getFirebaseUid())
                .email(user.getEmail())
                .role(user.getRole())
                .status(user.getStatus())
                .memberships(membershipDtos)
                .build();

        return ResponseEntity.ok(response);
    }

    @GetMapping("/auth/dev-token")
    public ResponseEntity<Map<String, String>> getDevToken(@RequestParam(defaultValue = "patient@carebridge.test") String email) {
        Map<String, String> response = new HashMap<>();
        response.put("token", "dev-token:" + email.trim().toLowerCase());
        response.put("email", email.trim().toLowerCase());
        response.put("instructions", "Pass 'Authorization: Bearer dev-token:" + email.trim().toLowerCase() + "' in HTTP headers");
        return ResponseEntity.ok(response);
    }
}
