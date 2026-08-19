-- Flyway Migration V7: Init Appointment-Aware Insurance Coverage Concerns Table

CREATE TABLE appointment_coverage_concerns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
    document_id UUID NOT NULL REFERENCES policy_documents(id) ON DELETE CASCADE,
    appointment_reason TEXT NOT NULL,
    assessment_status VARCHAR(50) NOT NULL,
    confidence VARCHAR(50),
    concern TEXT,
    reason TEXT,
    sources_json TEXT,
    warnings_json TEXT,
    disclaimer TEXT,
    analyzed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uk_appointment_document UNIQUE (appointment_id, document_id)
);

CREATE INDEX idx_coverage_concerns_lookup ON appointment_coverage_concerns (appointment_id, document_id);
