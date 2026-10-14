-- Material Testing & Laboratory Management
-- Additive migration. This does not alter or remove the legacy quality_tests flow.

CREATE SEQUENCE IF NOT EXISTS lab_sample_number_seq;
CREATE SEQUENCE IF NOT EXISTS lab_request_number_seq;

CREATE TABLE IF NOT EXISTS material_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS material_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES material_categories(id),
  code VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS unit_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(40) NOT NULL UNIQUE,
  symbol VARCHAR(40) NOT NULL,
  dimension VARCHAR(40) NOT NULL,
  factor_to_base NUMERIC NOT NULL DEFAULT 1,
  offset_to_base NUMERIC NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS test_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(250) NOT NULL,
  local_name VARCHAR(250),
  description TEXT,
  material_family VARCHAR(100),
  verification_status VARCHAR(30) NOT NULL DEFAULT 'NEEDS_VERIFICATION'
    CHECK (verification_status IN ('DRAFT', 'NEEDS_VERIFICATION', 'VERIFIED', 'APPROVED', 'RETIRED')),
  standard_org VARCHAR(100),
  standard_number VARCHAR(100),
  standard_part VARCHAR(100),
  edition_year INTEGER,
  amendment VARCHAR(100),
  clause VARCHAR(100),
  method_reference TEXT,
  purpose TEXT,
  formula_key VARCHAR(80),
  formula_version VARCHAR(30),
  source_notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES users(id),
  verified_by UUID REFERENCES users(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS test_definition_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_definition_id UUID NOT NULL REFERENCES test_definitions(id) ON DELETE CASCADE,
  material_type_id UUID REFERENCES material_types(id),
  material_category_id UUID REFERENCES material_categories(id),
  UNIQUE (test_definition_id, material_type_id, material_category_id),
  CHECK (material_type_id IS NOT NULL OR material_category_id IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS test_definition_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_definition_id UUID NOT NULL REFERENCES test_definitions(id) ON DELETE CASCADE,
  version_no INTEGER NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'NEEDS_VERIFICATION', 'VERIFIED', 'APPROVED', 'RETIRED')),
  parameter_schema JSONB NOT NULL DEFAULT '[]'::jsonb,
  acceptance_schema JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_notes TEXT,
  effective_from DATE,
  effective_to DATE,
  created_by UUID REFERENCES users(id),
  approved_by UUID REFERENCES users(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (test_definition_id, version_no)
);

CREATE TABLE IF NOT EXISTS test_definition_parameters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  definition_version_id UUID NOT NULL REFERENCES test_definition_versions(id) ON DELETE CASCADE,
  code VARCHAR(100) NOT NULL,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  help_text TEXT,
  input_type VARCHAR(30) NOT NULL DEFAULT 'NUMBER'
    CHECK (input_type IN ('NUMBER', 'TEXT', 'DATE', 'BOOLEAN', 'SELECT')),
  dimension VARCHAR(40),
  reference_unit VARCHAR(40),
  accepted_units JSONB NOT NULL DEFAULT '[]'::jsonb,
  precision_digits INTEGER,
  minimum_value NUMERIC,
  maximum_value NUMERIC,
  is_required BOOLEAN NOT NULL DEFAULT FALSE,
  formula_key VARCHAR(80),
  formula_version VARCHAR(30),
  report_visible BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (definition_version_id, code)
);

CREATE TABLE IF NOT EXISTS acceptance_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  definition_version_id UUID NOT NULL REFERENCES test_definition_versions(id) ON DELETE CASCADE,
  code VARCHAR(100) NOT NULL,
  name VARCHAR(200) NOT NULL,
  verification_status VARCHAR(30) NOT NULL DEFAULT 'NEEDS_VERIFICATION'
    CHECK (verification_status IN ('DRAFT', 'NEEDS_VERIFICATION', 'VERIFIED', 'APPROVED', 'RETIRED')),
  operator VARCHAR(30),
  rule_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  source_reference TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (definition_version_id, code)
);

CREATE TABLE IF NOT EXISTS material_samples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sample_code VARCHAR(80) NOT NULL UNIQUE DEFAULT ('QC-SMP-' || to_char(CURRENT_DATE, 'YYYY') || '-' || lpad(nextval('lab_sample_number_seq')::text, 6, '0')),
  site_id UUID NOT NULL REFERENCES sites(id),
  visit_id UUID REFERENCES site_visits(id),
  category_id UUID REFERENCES material_categories(id),
  material_type_id UUID REFERENCES material_types(id),
  material_description VARCHAR(500) NOT NULL,
  grade_or_class VARCHAR(150),
  source_or_manufacturer VARCHAR(250),
  supplier VARCHAR(250),
  batch_lot_heat VARCHAR(150),
  sampling_location TEXT,
  chainage VARCHAR(100),
  reduced_level VARCHAR(100),
  latitude NUMERIC,
  longitude NUMERIC,
  collected_at TIMESTAMPTZ,
  received_at TIMESTAMPTZ,
  collected_by UUID REFERENCES users(id),
  received_by UUID REFERENCES users(id),
  laboratory VARCHAR(250),
  quantity NUMERIC,
  quantity_unit VARCHAR(40),
  condition_on_receipt TEXT,
  preparation_notes TEXT,
  curing_notes TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'RECEIVED'
    CHECK (status IN ('COLLECTED', 'RECEIVED', 'IN_TESTING', 'COMPLETED', 'REJECTED')),
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
  CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180)
);

CREATE TABLE IF NOT EXISTS test_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_code VARCHAR(80) NOT NULL UNIQUE,
  site_id UUID NOT NULL REFERENCES sites(id),
  visit_id UUID REFERENCES site_visits(id),
  sample_id UUID NOT NULL REFERENCES material_samples(id),
  definition_version_id UUID NOT NULL REFERENCES test_definition_versions(id),
  status VARCHAR(30) NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'PENDING_TEST', 'PENDING_EVALUATION', 'PASS', 'FAIL', 'REVIEW_REQUIRED', 'RETEST_REQUIRED', 'APPROVED', 'SUPERSEDED')),
  requested_by UUID REFERENCES users(id),
  laboratory VARCHAR(250),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  due_date DATE,
  test_date DATE,
  submitted_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS test_specimens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_request_id UUID NOT NULL REFERENCES test_requests(id) ON DELETE CASCADE,
  specimen_code VARCHAR(100) NOT NULL,
  replicate_no INTEGER NOT NULL DEFAULT 1,
  dimensions JSONB NOT NULL DEFAULT '{}'::jsonb,
  cast_at TIMESTAMPTZ,
  curing_started_at TIMESTAMPTZ,
  test_at TIMESTAMPTZ,
  age_days NUMERIC,
  status VARCHAR(30) NOT NULL DEFAULT 'PLANNED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (test_request_id, specimen_code)
);

CREATE TABLE IF NOT EXISTS test_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_request_id UUID NOT NULL REFERENCES test_requests(id) ON DELETE CASCADE,
  specimen_id UUID REFERENCES test_specimens(id),
  parameter_id UUID REFERENCES test_definition_parameters(id),
  parameter_code VARCHAR(100) NOT NULL,
  raw_value TEXT,
  raw_unit VARCHAR(40),
  normalized_value NUMERIC,
  normalized_unit VARCHAR(40),
  value_text TEXT,
  value_boolean BOOLEAN,
  entered_by UUID REFERENCES users(id),
  revision_no INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS test_calculations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_request_id UUID NOT NULL REFERENCES test_requests(id) ON DELETE CASCADE,
  formula_key VARCHAR(80) NOT NULL,
  formula_version VARCHAR(30) NOT NULL,
  inputs JSONB NOT NULL DEFAULT '{}'::jsonb,
  outputs JSONB NOT NULL DEFAULT '{}'::jsonb,
  calculation_breakdown TEXT,
  calculated_by UUID REFERENCES users(id),
  calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS test_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_request_id UUID NOT NULL REFERENCES test_requests(id) ON DELETE CASCADE,
  status VARCHAR(30) NOT NULL CHECK (status IN ('PASS', 'FAIL', 'REVIEW_REQUIRED', 'RETEST_REQUIRED')),
  rule_version VARCHAR(30),
  results JSONB NOT NULL DEFAULT '[]'::jsonb,
  remarks TEXT,
  evaluated_by UUID REFERENCES users(id),
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS test_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_request_id UUID NOT NULL REFERENCES test_requests(id) ON DELETE CASCADE,
  action VARCHAR(30) NOT NULL CHECK (action IN ('SUBMITTED', 'RETURNED', 'APPROVED', 'REJECTED', 'SUPERSEDED')),
  remarks TEXT,
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS test_retests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  original_request_id UUID NOT NULL REFERENCES test_requests(id),
  retest_request_id UUID NOT NULL UNIQUE REFERENCES test_requests(id),
  corrective_action TEXT,
  linked_by UUID REFERENCES users(id),
  linked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (original_request_id <> retest_request_id)
);

CREATE TABLE IF NOT EXISTS test_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_request_id UUID REFERENCES test_requests(id) ON DELETE CASCADE,
  sample_id UUID REFERENCES material_samples(id) ON DELETE CASCADE,
  site_id UUID NOT NULL REFERENCES sites(id),
  visit_id UUID REFERENCES site_visits(id),
  attachment_type VARCHAR(40) NOT NULL,
  title VARCHAR(250),
  file_url TEXT,
  object_key TEXT,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (test_request_id IS NOT NULL OR sample_id IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS test_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type VARCHAR(60) NOT NULL,
  entity_id UUID NOT NULL,
  action VARCHAR(60) NOT NULL,
  before_state JSONB,
  after_state JSONB,
  actor_id UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION validate_lab_site_visit() RETURNS trigger AS $$
BEGIN
  IF NEW.visit_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM site_visits WHERE id = NEW.visit_id AND site_id = NEW.site_id
  ) THEN
    RAISE EXCEPTION 'Laboratory record visit does not belong to its site';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION validate_lab_request_links() RETURNS trigger AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM material_samples WHERE id = NEW.sample_id AND site_id = NEW.site_id) THEN
    RAISE EXCEPTION 'Laboratory test request sample does not belong to its site';
  END IF;
  IF NEW.visit_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM site_visits WHERE id = NEW.visit_id AND site_id = NEW.site_id
  ) THEN
    RAISE EXCEPTION 'Laboratory test request visit does not belong to its site';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_lab_sample_site_visit') THEN
    CREATE TRIGGER trg_lab_sample_site_visit BEFORE INSERT OR UPDATE ON material_samples
      FOR EACH ROW EXECUTE FUNCTION validate_lab_site_visit();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_lab_request_links') THEN
    CREATE TRIGGER trg_lab_request_links BEFORE INSERT OR UPDATE ON test_requests
      FOR EACH ROW EXECUTE FUNCTION validate_lab_request_links();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_lab_attachment_site_visit') THEN
    CREATE TRIGGER trg_lab_attachment_site_visit BEFORE INSERT OR UPDATE ON test_attachments
      FOR EACH ROW EXECUTE FUNCTION validate_lab_site_visit();
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_material_samples_site_visit ON material_samples(site_id, visit_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_test_requests_site_status ON test_requests(site_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_test_requests_sample ON test_requests(sample_id);
CREATE INDEX IF NOT EXISTS idx_test_observations_request ON test_observations(test_request_id, parameter_code, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_test_audit_entity ON test_audit_log(entity_type, entity_id, created_at DESC);

INSERT INTO material_categories (code, name, description, sort_order) VALUES
  ('CEMENT_SCM', 'Cement / SCM', 'Cement, supplementary cementitious materials and blended binders.', 1),
  ('FINE_AGGREGATE', 'Fine aggregate / sand', 'Natural or manufactured fine aggregate.', 2),
  ('COARSE_AGGREGATE', 'Coarse aggregate / crushed stone', 'Coarse aggregate and crushed stone.', 3),
  ('FRESH_CONCRETE', 'Fresh concrete', 'Fresh concrete sampling and field checks.', 4),
  ('HARDENED_CONCRETE', 'Hardened concrete', 'Hardened concrete specimens and cores.', 5),
  ('REINFORCEMENT_STEEL', 'Reinforcement / structural steel', 'Reinforcement and structural steel products.', 6),
  ('SOIL_EARTHWORK', 'Soil / moorum / earthwork', 'Soil, moorum, embankment and subgrade materials.', 7),
  ('CONSTRUCTION_WATER', 'Construction water', 'Water used for construction and curing.', 8),
  ('BRICKS_MASONRY', 'Bricks / masonry', 'Bricks, blocks and masonry units.', 9),
  ('NATURAL_STONE', 'Natural / building stone', 'Natural and building stone products.', 10),
  ('GROUT', 'Grout / grouting materials', 'Cementitious and chemical grout materials.', 11),
  ('ADMIXTURE', 'Chemical admixtures', 'Chemical admixtures for concrete and mortar.', 12),
  ('PIPES_FITTINGS', 'Pipes / culverts / fittings', 'Pipes, culverts and associated fittings.', 13),
  ('HYDRAULIC_COMPONENTS', 'Gates / hoists / waterstops / hydraulic components', 'Hydraulic and embedded project components.', 14),
  ('OTHER', 'Other project materials', 'Project material not covered by another category.', 15)
ON CONFLICT (code) DO NOTHING;

INSERT INTO material_types (category_id, code, name, description)
SELECT c.id, v.code, v.name, v.description
FROM (VALUES
  ('CEMENT_SCM', 'OPC', 'Ordinary Portland cement', 'Binder type to be confirmed against procurement records.'),
  ('CEMENT_SCM', 'PPC', 'Portland pozzolana cement', 'Binder type to be confirmed against procurement records.'),
  ('FINE_AGGREGATE', 'SAND', 'Fine aggregate / sand', 'Source and grading designation are recorded per sample.'),
  ('COARSE_AGGREGATE', 'COARSE_AGGREGATE', 'Coarse aggregate', 'Size/source are recorded per sample.'),
  ('FRESH_CONCRETE', 'FRESH_CONCRETE', 'Fresh concrete', 'Grade and mix reference are recorded per sample.'),
  ('HARDENED_CONCRETE', 'CONCRETE_CUBE', 'Concrete cube', 'Specimen age and dimensions are recorded per request.'),
  ('REINFORCEMENT_STEEL', 'REINFORCEMENT', 'Reinforcement steel', 'Heat/lot and grade are recorded per sample.'),
  ('SOIL_EARTHWORK', 'SOIL', 'Soil / moorum', 'Layer/location and classification are recorded per sample.'),
  ('CONSTRUCTION_WATER', 'WATER', 'Construction water', 'Source and collection conditions are recorded per sample.'),
  ('BRICKS_MASONRY', 'BRICK', 'Brick / masonry unit', 'Size/class and source are recorded per sample.'),
  ('NATURAL_STONE', 'STONE', 'Natural/building stone', 'Stone type and source are recorded per sample.'),
  ('GROUT', 'GROUT', 'Grout material', 'Product/batch and mix details are recorded per sample.'),
  ('ADMIXTURE', 'ADMIXTURE', 'Chemical admixture', 'Product/batch and manufacturer are recorded per sample.'),
  ('PIPES_FITTINGS', 'PIPE', 'Pipe / culvert / fitting', 'Product dimensions and batch are recorded per sample.'),
  ('HYDRAULIC_COMPONENTS', 'HYDRAULIC_COMPONENT', 'Hydraulic component', 'Component identity and inspection evidence are recorded per sample.'),
  ('OTHER', 'OTHER', 'Other project material', 'Describe the material fully in the sample record.')
) AS v(category_code, code, name, description)
JOIN material_categories c ON c.code = v.category_code
ON CONFLICT (code) DO NOTHING;

INSERT INTO unit_definitions (code, symbol, dimension, factor_to_base) VALUES
  ('M', 'm', 'LENGTH', 1), ('MM', 'mm', 'LENGTH', 0.001), ('CM', 'cm', 'LENGTH', 0.01),
  ('KG', 'kg', 'MASS', 1), ('G', 'g', 'MASS', 0.001),
  ('M3', 'm³', 'VOLUME', 1), ('CM3', 'cm³', 'VOLUME', 0.000001),
  ('PA', 'Pa', 'PRESSURE', 1), ('KPA', 'kPa', 'PRESSURE', 1000), ('MPA', 'MPa', 'PRESSURE', 1000000),
  ('PERCENT', '%', 'PERCENT', 1), ('KN', 'kN', 'FORCE', 1000), ('N', 'N', 'FORCE', 1)
ON CONFLICT (code) DO NOTHING;

INSERT INTO test_definitions (code, name, description, material_family, verification_status, purpose, formula_key, formula_version, source_notes) VALUES
  ('CEMENT_SOUNDNESS', 'Cement soundness', 'Record cement soundness observations and measured values.', 'CEMENT_SCM', 'NEEDS_VERIFICATION', 'Assess the specified cement property after the applicable method is verified.', NULL, NULL, 'Standard number, edition, clause and acceptance values require project verification.'),
  ('CEMENT_COMPRESSIVE', 'Cement compressive strength', 'Record cement mortar strength observations.', 'CEMENT_SCM', 'NEEDS_VERIFICATION', 'Assess the specified cement property after the applicable method is verified.', 'COMPRESSIVE_STRENGTH_LOAD_AREA', '1', 'Standard number, edition, clause and acceptance values require project verification.'),
  ('AGGREGATE_GRADING', 'Aggregate grading', 'Record sieve masses and grading calculations.', 'FINE_AGGREGATE', 'NEEDS_VERIFICATION', 'Calculate retained, passing and cumulative grading values.', 'GRADING_PERCENTAGES', '1', 'Sieve series and grading limits must be configured from the approved project reference.'),
  ('AGGREGATE_ABSORPTION', 'Aggregate water absorption', 'Record dry and saturated masses for absorption calculation.', 'COARSE_AGGREGATE', 'NEEDS_VERIFICATION', 'Calculate water absorption from recorded masses.', 'WATER_ABSORPTION', '1', 'Acceptance values require project verification.'),
  ('FRESH_CONCRETE_SLUMP', 'Fresh concrete workability', 'Record fresh concrete workability observations.', 'FRESH_CONCRETE', 'NEEDS_VERIFICATION', 'Record the project-defined workability check.', NULL, NULL, 'Method and target range require project verification.'),
  ('CONCRETE_COMPRESSIVE', 'Concrete compressive strength', 'Record specimen dimensions and failure loads.', 'HARDENED_CONCRETE', 'NEEDS_VERIFICATION', 'Calculate compressive strength from load and area.', 'COMPRESSIVE_STRENGTH_LOAD_AREA', '1', 'Specimen size, age, method and acceptance values require project verification.'),
  ('STEEL_TENSILE', 'Steel tensile properties', 'Record steel tensile observations and results.', 'REINFORCEMENT_STEEL', 'NEEDS_VERIFICATION', 'Record project-required tensile properties.', NULL, NULL, 'Standard number, edition, clause and acceptance values require project verification.'),
  ('SOIL_MOISTURE', 'Soil moisture content', 'Record wet and dry masses.', 'SOIL_EARTHWORK', 'NEEDS_VERIFICATION', 'Calculate moisture content from recorded masses.', 'MOISTURE_CONTENT', '1', 'Acceptance values require project verification.'),
  ('SOIL_DRY_DENSITY', 'Soil dry density', 'Record bulk density and moisture content.', 'SOIL_EARTHWORK', 'NEEDS_VERIFICATION', 'Calculate dry density from bulk density and moisture content.', 'DRY_DENSITY_FROM_MOISTURE', '1', 'Acceptance values require project verification.'),
  ('SOIL_COMPACTION', 'Soil relative compaction', 'Link field dry density to approved maximum dry density.', 'SOIL_EARTHWORK', 'NEEDS_VERIFICATION', 'Calculate relative compaction against linked MDD.', 'RELATIVE_COMPACTION', '1', 'MDD source and acceptance values require project verification.'),
  ('WATER_QUALITY', 'Construction water quality', 'Record construction water observations.', 'CONSTRUCTION_WATER', 'NEEDS_VERIFICATION', 'Record project-required water quality properties.', NULL, NULL, 'Method and acceptance values require project verification.'),
  ('BRICK_COMPRESSIVE', 'Masonry unit compressive strength', 'Record masonry unit failure loads and area.', 'BRICKS_MASONRY', 'NEEDS_VERIFICATION', 'Calculate compressive strength from load and area.', 'COMPRESSIVE_STRENGTH_LOAD_AREA', '1', 'Standard number, edition, clause and acceptance values require project verification.'),
  ('STONE_ABSORPTION', 'Building stone water absorption', 'Record dry and saturated masses.', 'NATURAL_STONE', 'NEEDS_VERIFICATION', 'Calculate water absorption from recorded masses.', 'WATER_ABSORPTION', '1', 'Acceptance values require project verification.'),
  ('GROUT_FLOW', 'Grout flow / workability', 'Record grout workability observations.', 'GROUT', 'NEEDS_VERIFICATION', 'Record project-defined grout workability check.', NULL, NULL, 'Method and acceptance values require project verification.'),
  ('ADMIXTURE_COMPATIBILITY', 'Admixture compatibility', 'Record admixture compatibility observations.', 'ADMIXTURE', 'NEEDS_VERIFICATION', 'Record project-defined admixture checks.', NULL, NULL, 'Method and acceptance values require project verification.'),
  ('PIPE_DIMENSION', 'Pipe / fitting dimensions', 'Record dimensional and visual observations.', 'PIPES_FITTINGS', 'NEEDS_VERIFICATION', 'Record approved project dimensional checks.', NULL, NULL, 'Reference and tolerance require project verification.'),
  ('HYDRAULIC_COMPONENT_INSPECTION', 'Hydraulic component inspection', 'Record gates, hoists, waterstops and component observations.', 'HYDRAULIC_COMPONENTS', 'NEEDS_VERIFICATION', 'Record approved project inspection observations.', NULL, NULL, 'Reference and acceptance values require project verification.'),
  ('OTHER_CUSTOM', 'Other project material test', 'Configurable record for another project material.', 'OTHER', 'NEEDS_VERIFICATION', 'Record a project-defined test after its reference is verified.', NULL, NULL, 'Configure the method and criteria before technical use.')
ON CONFLICT (code) DO NOTHING;

INSERT INTO test_definition_versions (test_definition_id, version_no, status, source_notes)
SELECT id, 1, verification_status, source_notes
FROM test_definitions d
WHERE NOT EXISTS (
  SELECT 1 FROM test_definition_versions v WHERE v.test_definition_id = d.id AND v.version_no = 1
);

INSERT INTO test_definition_materials (test_definition_id, material_category_id)
SELECT d.id, c.id
FROM test_definitions d
JOIN material_categories c ON c.code = d.material_family
ON CONFLICT DO NOTHING;

INSERT INTO test_definition_parameters (definition_version_id, code, name, description, input_type, dimension, reference_unit, accepted_units, is_required, sort_order)
SELECT v.id, p.code, p.name, p.description, p.input_type, p.dimension, p.reference_unit, p.accepted_units::jsonb, TRUE, p.sort_order
FROM test_definition_versions v
JOIN test_definitions d ON d.id = v.test_definition_id
JOIN (VALUES
  ('MOISTURE_CONTENT', 'wetMass', 'Wet mass', 'Mass before drying.', 'NUMBER', 'MASS', 'kg', '["kg","g"]', 1),
  ('MOISTURE_CONTENT', 'dryMass', 'Dry mass', 'Mass after drying.', 'NUMBER', 'MASS', 'kg', '["kg","g"]', 2),
  ('WATER_ABSORPTION', 'dryMass', 'Dry mass', 'Dry specimen mass.', 'NUMBER', 'MASS', 'kg', '["kg","g"]', 1),
  ('WATER_ABSORPTION', 'saturatedMass', 'Saturated mass', 'Saturated specimen mass.', 'NUMBER', 'MASS', 'kg', '["kg","g"]', 2),
  ('COMPRESSIVE_STRENGTH_LOAD_AREA', 'load', 'Failure load', 'Recorded failure load.', 'NUMBER', 'FORCE', 'N', '["N","kN"]', 1),
  ('COMPRESSIVE_STRENGTH_LOAD_AREA', 'area', 'Loaded area', 'Loaded area used in the calculation.', 'NUMBER', 'AREA', 'm²', '["m²","cm²"]', 2),
  ('DRY_DENSITY_FROM_MOISTURE', 'bulkDensity', 'Bulk density', 'Measured bulk or wet density.', 'NUMBER', 'DENSITY', 'kg/m³', '["kg/m³","g/cm³"]', 1),
  ('DRY_DENSITY_FROM_MOISTURE', 'moisturePercent', 'Moisture content', 'Moisture content as a percentage number.', 'NUMBER', 'PERCENT', '%', '["%"]', 2),
  ('RELATIVE_COMPACTION', 'fieldDryDensity', 'Field dry density', 'Measured field dry density.', 'NUMBER', 'DENSITY', 'kg/m³', '["kg/m³","g/cm³"]', 1),
  ('RELATIVE_COMPACTION', 'maximumDryDensity', 'Maximum dry density', 'Linked approved maximum dry density.', 'NUMBER', 'DENSITY', 'kg/m³', '["kg/m³","g/cm³"]', 2)
) AS p(formula_key, code, name, description, input_type, dimension, reference_unit, accepted_units, sort_order)
ON d.formula_key = p.formula_key
WHERE v.version_no = 1
ON CONFLICT (definition_version_id, code) DO NOTHING;
