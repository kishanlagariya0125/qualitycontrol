-- Research catalogue metadata and criterion evidence.  The catalogue is
-- intentionally separate from the existing test master so its source status
-- remains visible and can be refreshed without rewriting historical results.

ALTER TABLE test_definitions ADD COLUMN IF NOT EXISTS catalogue_id VARCHAR(20);
ALTER TABLE test_definitions ADD COLUMN IF NOT EXISTS evidence_status VARCHAR(10);
ALTER TABLE test_definition_parameters ADD COLUMN IF NOT EXISTS parameter_role VARCHAR(20) NOT NULL DEFAULT 'INPUT';
ALTER TABLE acceptance_rules ADD COLUMN IF NOT EXISTS evidence_status VARCHAR(10);
ALTER TABLE acceptance_rules ADD COLUMN IF NOT EXISTS rule_type VARCHAR(20);
ALTER TABLE acceptance_rules ADD COLUMN IF NOT EXISTS source_type VARCHAR(30) NOT NULL DEFAULT 'STANDARD';
ALTER TABLE acceptance_rules ADD COLUMN IF NOT EXISTS criterion_version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE acceptance_rules ADD COLUMN IF NOT EXISTS original_rule_config JSONB;
ALTER TABLE test_evaluations ADD COLUMN IF NOT EXISTS criteria_snapshot_id UUID REFERENCES test_criteria_snapshots(id);

CREATE TABLE IF NOT EXISTS research_catalogue_tests (
  catalogue_id VARCHAR(20) PRIMARY KEY,
  section_code VARCHAR(2) NOT NULL,
  test_definition_id UUID NOT NULL UNIQUE REFERENCES test_definitions(id) ON DELETE CASCADE,
  definition_version_id UUID NOT NULL REFERENCES test_definition_versions(id) ON DELETE CASCADE,
  input_spec TEXT NOT NULL,
  method_reference TEXT,
  criterion_text TEXT,
  rule_type VARCHAR(20),
  evidence_status VARCHAR(10) NOT NULL CHECK (evidence_status IN ('VSR', 'VPR', 'NV', 'NV-C', 'TG')),
  original_status VARCHAR(80) NOT NULL,
  parameter_count INTEGER NOT NULL DEFAULT 0 CHECK (parameter_count >= 0),
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_research_catalogue_section ON research_catalogue_tests(section_code);
CREATE INDEX IF NOT EXISTS idx_research_catalogue_evidence ON research_catalogue_tests(evidence_status);

ALTER TABLE test_criteria_overrides ADD COLUMN IF NOT EXISTS criterion_version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE test_criteria_overrides ADD COLUMN IF NOT EXISTS evidence_status VARCHAR(10) NOT NULL DEFAULT 'VPR';
ALTER TABLE test_criteria_overrides ADD COLUMN IF NOT EXISTS source_type VARCHAR(30) NOT NULL DEFAULT 'PROJECT_SPECIFICATION';
ALTER TABLE test_criteria_overrides ADD COLUMN IF NOT EXISTS confirmed_by UUID REFERENCES users(id);
ALTER TABLE test_criteria_overrides ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'test_criteria_overrides_status_check') THEN
    ALTER TABLE test_criteria_overrides DROP CONSTRAINT test_criteria_overrides_status_check;
  END IF;
END $$;

UPDATE test_criteria_overrides
SET status = 'DRAFT'
WHERE status = 'PENDING';

UPDATE test_criteria_overrides
SET status = 'VERIFIED', evidence_status = 'VPR'
WHERE status = 'APPROVED';

DO $$
BEGIN
  ALTER TABLE test_criteria_overrides ADD CONSTRAINT test_criteria_overrides_status_check
    CHECK (status IN ('DRAFT', 'VERIFIED', 'REJECTED', 'RETIRED'));
END $$;

INSERT INTO unit_definitions (code, symbol, dimension, factor_to_base)
VALUES ('KG_PER_M', 'kg/m', 'DENSITY', 1)
ON CONFLICT (code) DO NOTHING;
