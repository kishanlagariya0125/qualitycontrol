-- Additive photo-storage and capture metadata for R2-backed uploads.
-- Existing rows remain intact and are marked LEGACY for compatibility.

ALTER TABLE site_photos
  ADD COLUMN IF NOT EXISTS accuracy_meters NUMERIC(10, 2),
  ADD COLUMN IF NOT EXISTS location_source VARCHAR(20) NOT NULL DEFAULT 'LEGACY',
  ADD COLUMN IF NOT EXISTS captured_address TEXT,
  ADD COLUMN IF NOT EXISTS original_object_key VARCHAR(1000),
  ADD COLUMN IF NOT EXISTS stamped_object_key VARCHAR(1000);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'site_photos'::regclass
      AND conname = 'site_photos_location_source_check'
  ) THEN
    ALTER TABLE site_photos
      ADD CONSTRAINT site_photos_location_source_check
      CHECK (location_source IN ('CURRENT_LOCATION', 'SEARCH', 'MAP_ADJUSTED', 'UNAVAILABLE', 'LEGACY'));
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'site_photos'::regclass
      AND conname = 'site_photos_accuracy_check'
  ) THEN
    ALTER TABLE site_photos
      ADD CONSTRAINT site_photos_accuracy_check
      CHECK (accuracy_meters IS NULL OR (accuracy_meters >= 0 AND accuracy_meters <= 100000));
  END IF;
END $$;
