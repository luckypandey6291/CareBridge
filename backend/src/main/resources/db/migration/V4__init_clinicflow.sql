-- CareBridge Phase 4: ClinicFlow Core Migration

CREATE TABLE IF NOT EXISTS appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    patient_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scheduled_start TIMESTAMP WITH TIME ZONE NOT NULL,
    scheduled_end TIMESTAMP WITH TIME ZONE NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'SCHEDULED',
    reason VARCHAR(255) NOT NULL DEFAULT 'General Consultation',
    notes TEXT,
    checked_in_at TIMESTAMP WITH TIME ZONE,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    parent_appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_appointments_clinic_start ON appointments(clinic_id, scheduled_start);
CREATE INDEX IF NOT EXISTS idx_appointments_provider_start ON appointments(provider_user_id, scheduled_start);
CREATE INDEX IF NOT EXISTS idx_appointments_patient_start ON appointments(patient_user_id, scheduled_start);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
