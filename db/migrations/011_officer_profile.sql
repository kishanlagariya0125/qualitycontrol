ALTER TABLE users
  ADD COLUMN IF NOT EXISTS first_name VARCHAR(100),
  ADD COLUMN IF NOT EXISTS middle_name VARCHAR(100),
  ADD COLUMN IF NOT EXISTS last_name VARCHAR(100),
  ADD COLUMN IF NOT EXISTS hrpn_number VARCHAR(8),
  ADD COLUMN IF NOT EXISTS office_name VARCHAR(255),
  ADD COLUMN IF NOT EXISTS profile_completed_at TIMESTAMPTZ;

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_hrpn_number_format;
ALTER TABLE users ADD CONSTRAINT users_hrpn_number_format
  CHECK (hrpn_number IS NULL OR hrpn_number ~ '^[0-9]{8}$');

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_hrpn_number_unique
  ON users(hrpn_number) WHERE hrpn_number IS NOT NULL;
