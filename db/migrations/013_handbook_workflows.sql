-- Handbook-controlled workflow metadata. This is additive and preserves history.
INSERT INTO material_categories (code, name, description, sort_order)
VALUES ('BITUMEN', 'Bitumen / asphalt binder', 'Bitumen and asphalt binder laboratory tests.', 16)
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS book_test_workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(100) NOT NULL UNIQUE,
  source_priority INTEGER NOT NULL DEFAULT 1,
  source_book VARCHAR(120) NOT NULL,
  material_family VARCHAR(100) NOT NULL,
  name VARCHAR(250) NOT NULL,
  group_name VARCHAR(120) NOT NULL,
  methods JSONB NOT NULL DEFAULT '[]'::jsonb,
  parameters JSONB NOT NULL DEFAULT '[]'::jsonb,
  formula_key VARCHAR(100),
  report_section VARCHAR(120) NOT NULL,
  report_template JSONB NOT NULL DEFAULT '{}'::jsonb,
  acceptance_mode VARCHAR(30) NOT NULL DEFAULT 'REVIEW_REQUIRED',
  source_note TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_book_test_workflows_family
  ON book_test_workflows(material_family, group_name);

ALTER TABLE test_definitions ADD COLUMN IF NOT EXISTS book_workflow_code VARCHAR(100);
ALTER TABLE test_definition_versions ADD COLUMN IF NOT EXISTS book_workflow JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE test_requests ADD COLUMN IF NOT EXISTS method_code VARCHAR(100);
