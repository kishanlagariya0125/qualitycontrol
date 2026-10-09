-- Additive site-location fields for manual/search/GPS workflows.
-- Existing location columns and records are preserved.

ALTER TABLE sites
  ADD COLUMN IF NOT EXISTS state VARCHAR(100),
  ADD COLUMN IF NOT EXISTS pincode VARCHAR(6),
  ADD COLUMN IF NOT EXISTS location_source VARCHAR(20) NOT NULL DEFAULT 'MANUAL',
  ADD COLUMN IF NOT EXISTS gps_accuracy_m NUMERIC(10, 2);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'sites'::regclass
      AND conname = 'sites_location_source_check'
  ) THEN
    ALTER TABLE sites
      ADD CONSTRAINT sites_location_source_check
      CHECK (location_source IN ('MANUAL', 'SEARCH', 'CURRENT_LOCATION'));
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'sites'::regclass
      AND conname = 'sites_pincode_check'
  ) THEN
    ALTER TABLE sites
      ADD CONSTRAINT sites_pincode_check
      CHECK (pincode IS NULL OR pincode ~ '^[0-9]{6}$');
  END IF;
END $$;
