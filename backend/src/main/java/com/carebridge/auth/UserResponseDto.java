package com.carebridge.auth;

import com.carebridge.user.UserRole;
import com.carebridge.user.UserStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserResponseDto {
    private UUID id;
    private String firebaseUid;
    private String email;
    private UserRole role;
    private UserStatus status;
    private List<ClinicMembershipDto> memberships;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ClinicMembershipDto {
        private UUID clinicId;
        private String clinicName;
        private String clinicSlug;
        private String memberRole;
    }
}
