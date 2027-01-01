-- Laboratory report signatures, approval workflow and calculation-audit document.
-- Additive migration: existing reports remain readable.

CREATE TABLE IF NOT EXISTS officer_signatures (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  signature_data TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE reports ADD COLUMN IF NOT EXISTS calculation_file_url VARCHAR(1000);
ALTER TABLE reports ADD COLUMN IF NOT EXISTS signature_status VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL';
ALTER TABLE reports ADD COLUMN IF NOT EXISTS testing_officer_name VARCHAR(255);
ALTER TABLE reports ADD COLUMN IF NOT EXISTS site_verifier_role VARCHAR(120);
ALTER TABLE reports ADD COLUMN IF NOT EXISTS site_verifier_name VARCHAR(255);
ALTER TABLE reports ADD COLUMN IF NOT EXISTS site_verifier_email VARCHAR(255);
ALTER TABLE reports ADD COLUMN IF NOT EXISTS site_engineer_name VARCHAR(255);

CREATE TABLE IF NOT EXISTS report_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  approver_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  approver_name VARCHAR(255) NOT NULL,
  approver_email VARCHAR(255) NOT NULL,
  approver_role VARCHAR(120) NOT NULL,
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  token_expires_at TIMESTAMPTZ NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'EXPIRED')),
  approved_at TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (report_id)
);

CREATE INDEX IF NOT EXISTS idx_report_approvals_email ON report_approvals(approver_email);
CREATE INDEX IF NOT EXISTS idx_report_approvals_expires ON report_approvals(token_expires_at);

ALTER TABLE test_evaluations ADD COLUMN IF NOT EXISTS confidence_level VARCHAR(20) NOT NULL DEFAULT 'LOW';
ALTER TABLE test_evaluations ADD COLUMN IF NOT EXISTS confidence_reason TEXT;
ALTER TABLE test_evaluations ADD COLUMN IF NOT EXISTS correction_reason TEXT;
