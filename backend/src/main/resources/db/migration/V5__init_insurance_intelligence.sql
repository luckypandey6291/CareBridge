-- =============================================
-- V5: Insurance Intelligence (Phase 5)
-- PolicyDocuments + Chunks + Native Array Embeddings + Analysis + Q&A
-- =============================================

-- Drop existing tables if partially created
DROP TABLE IF EXISTS policy_questions CASCADE;
DROP TABLE IF EXISTS policy_analysis CASCADE;
DROP TABLE IF EXISTS policy_chunks CASCADE;
DROP TABLE IF EXISTS policy_documents CASCADE;

-- 1. Policy document metadata
CREATE TABLE policy_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    original_file_name VARCHAR(255) NOT NULL,
    content_type VARCHAR(100) NOT NULL DEFAULT 'application/pdf',
    file_size_bytes BIGINT,
    storage_path TEXT NOT NULL,
    processing_status VARCHAR(50) NOT NULL DEFAULT 'UPLOADED',
    page_count INTEGER,
    error_message TEXT,
    uploaded_at TIMESTAMPTZ DEFAULT NOW(),
    processed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_policy_documents_owner ON policy_documents(owner_user_id);
CREATE INDEX idx_policy_documents_status ON policy_documents(processing_status);

-- 2. Policy chunks with vector embeddings (768-dim float array, PostgreSQL native float8[])
CREATE TABLE policy_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES policy_documents(id) ON DELETE CASCADE,
    page_number INTEGER,
    section_heading VARCHAR(500),
    chunk_text TEXT NOT NULL,
    chunk_index INTEGER NOT NULL,
    embedding FLOAT8[],
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_policy_chunks_document ON policy_chunks(document_id);

-- 3. Structured policy analysis (one per document)
CREATE TABLE policy_analysis (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL UNIQUE REFERENCES policy_documents(id) ON DELETE CASCADE,
    analysis_json JSONB NOT NULL DEFAULT '{}',
    generated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Q&A history
CREATE TABLE policy_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES policy_documents(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    answer_json JSONB NOT NULL DEFAULT '{}',
    appointment_context_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
    asked_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_policy_questions_document ON policy_questions(document_id);
CREATE INDEX idx_policy_questions_user ON policy_questions(user_id);

-- 5. Audit log entry
INSERT INTO system_audit_log (event_name, description)
VALUES ('PHASE5_INSURANCE_INTELLIGENCE', 'Insurance Intelligence tables initialized: policy_documents, policy_chunks (float8[]), policy_analysis, policy_questions');
