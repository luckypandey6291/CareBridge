package com.carebridge.insurance;

import com.carebridge.appointment.Appointment;
import jakarta.persistence.*;
import lombok.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "appointment_coverage_concerns", uniqueConstraints = {
    @UniqueConstraint(name = "uk_appointment_document", columnNames = {"appointment_id", "document_id"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AppointmentCoverageConcern {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "appointment_id", nullable = false)
    private Appointment appointment;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "document_id", nullable = false)
    private PolicyDocument document;

    @Column(name = "appointment_reason", nullable = false, columnDefinition = "TEXT")
    private String appointmentReason;

    @Column(name = "assessment_status", nullable = false, length = 50)
    private String assessmentStatus;

    @Column(length = 50)
    private String confidence;

    @Column(columnDefinition = "TEXT")
    private String concern;

    @Column(columnDefinition = "TEXT")
    private String reason;

    @Column(name = "sources_json", columnDefinition = "TEXT")
    private String sourcesJson;

    @Column(name = "warnings_json", columnDefinition = "TEXT")
    private String warningsJson;

    @Column(columnDefinition = "TEXT")
    private String disclaimer;

    @Column(name = "analyzed_at", nullable = false)
    private OffsetDateTime analyzedAt;
}
