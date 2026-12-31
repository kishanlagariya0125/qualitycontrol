CREATE TABLE IF NOT EXISTS officer_role_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_officer_role_requests_user_date
  ON officer_role_requests(user_id, requested_at DESC);
CREATE INDEX IF NOT EXISTS idx_officer_role_requests_pending
  ON officer_role_requests(status, requested_at DESC);
