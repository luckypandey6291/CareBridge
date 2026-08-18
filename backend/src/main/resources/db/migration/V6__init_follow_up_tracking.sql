-- CareBridge Phase 6: Follow-up Tracking Migration

ALTER TABLE appointments
    ADD COLUMN IF NOT EXISTS follow_up_required BOOLEAN DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS follow_up_due_date DATE,
    ADD COLUMN IF NOT EXISTS follow_up_note TEXT;

CREATE INDEX IF NOT EXISTS idx_appointments_follow_up ON appointments(patient_user_id, follow_up_required, follow_up_due_date);
