-- CareBridge AI Database Migration V1: Foundation Setup
-- Infrastructure & Flyway Baseline initialization for plain PostgreSQL

CREATE TABLE IF NOT EXISTS system_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO system_audit_log (event_name, description)
VALUES ('SYSTEM_INIT', 'CareBridge AI Phase 1 Database Baseline Initialized Successfully');
