package com.carebridge.clinic.dto;

import com.carebridge.clinic.Clinic;
import lombok.*;

import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClinicResponse {

    private UUID id;
    private String name;
    private String slug;
    private String address;
    private String city;
    private String status;

    public static ClinicResponse fromEntity(Clinic clinic) {
        if (clinic == null) return null;
        return ClinicResponse.builder()
                .id(clinic.getId())
                .name(clinic.getName())
                .slug(clinic.getSlug())
                .status(clinic.getStatus() != null ? clinic.getStatus().name() : "ACTIVE")
                .build();
    }
}
