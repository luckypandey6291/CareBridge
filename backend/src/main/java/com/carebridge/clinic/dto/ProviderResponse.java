package com.carebridge.clinic.dto;

import com.carebridge.user.User;
import lombok.*;

import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProviderResponse {

    private UUID userId;
    private String email;
    private String name;
    private String role;
    private UUID clinicId;

    public static ProviderResponse fromUser(User user, UUID clinicId) {
        if (user == null) return null;
        String name = user.getEmail() != null ? user.getEmail().split("@")[0] : "Doctor";
        name = name.substring(0, 1).toUpperCase() + name.substring(1);
        if (!name.toLowerCase().startsWith("dr")) {
            name = "Dr. " + name;
        }

        return ProviderResponse.builder()
                .userId(user.getId())
                .email(user.getEmail())
                .name(name)
                .role(user.getRole() != null ? user.getRole().name() : "PROVIDER")
                .clinicId(clinicId)
                .build();
    }
}
