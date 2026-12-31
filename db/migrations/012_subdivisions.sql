CREATE TABLE IF NOT EXISTS subdivisions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  deputy_name VARCHAR(255) NOT NULL,
  deputy_mobile VARCHAR(10) NOT NULL CHECK (deputy_mobile ~ '^[0-9]{10}$'),
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_subdivisions_name_creator
  ON subdivisions (lower(name), created_by);

ALTER TABLE sites
  ADD COLUMN IF NOT EXISTS subdivision_id UUID REFERENCES subdivisions(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS so_name VARCHAR(255),
  ADD COLUMN IF NOT EXISTS so_mobile VARCHAR(10);

ALTER TABLE sites DROP CONSTRAINT IF EXISTS sites_so_mobile_format;
ALTER TABLE sites ADD CONSTRAINT sites_so_mobile_format
  CHECK (so_mobile IS NULL OR so_mobile ~ '^[0-9]{10}$');

CREATE INDEX IF NOT EXISTS idx_subdivisions_created_by ON subdivisions(created_by);
CREATE INDEX IF NOT EXISTS idx_sites_subdivision ON sites(subdivision_id);
