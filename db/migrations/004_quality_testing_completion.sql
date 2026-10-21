-- Complete the quality-testing workflow without changing legacy quality_tests.

CREATE SEQUENCE IF NOT EXISTS custom_test_number_seq;

ALTER TABLE test_definitions ADD COLUMN IF NOT EXISTS definition_kind VARCHAR(20) NOT NULL DEFAULT 'PREDEFINED';
ALTER TABLE test_definitions ADD COLUMN IF NOT EXISTS test_scope VARCHAR(30) NOT NULL DEFAULT 'LABORATORY';
ALTER TABLE test_definitions ADD COLUMN IF NOT EXISTS source_url TEXT;
ALTER TABLE test_definitions ADD COLUMN IF NOT EXISTS last_verified_at TIMESTAMPTZ;

ALTER TABLE test_requests ADD COLUMN IF NOT EXISTS material_grade VARCHAR(150);
ALTER TABLE test_requests ADD COLUMN IF NOT EXISTS criteria_snapshot_id UUID;

ALTER TABLE test_observations ADD COLUMN IF NOT EXISTS value_source VARCHAR(20) NOT NULL DEFAULT 'MEASURED';
ALTER TABLE test_observations ADD COLUMN IF NOT EXISTS unit_dimension VARCHAR(40);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'test_requests_status_check') THEN
    ALTER TABLE test_requests DROP CONSTRAINT test_requests_status_check;
  END IF;
  ALTER TABLE test_requests ADD CONSTRAINT test_requests_status_check CHECK (
    status IN ('DRAFT', 'PENDING_TEST', 'PENDING_EVALUATION', 'PASS', 'FAIL', 'REVIEW_REQUIRED', 'NOT_EVALUATED', 'RETEST_REQUIRED', 'APPROVED', 'SUPERSEDED')
  );
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'test_evaluations_status_check') THEN
    ALTER TABLE test_evaluations DROP CONSTRAINT test_evaluations_status_check;
  END IF;
  ALTER TABLE test_evaluations ADD CONSTRAINT test_evaluations_status_check CHECK (
    status IN ('PASS', 'FAIL', 'REVIEW_REQUIRED', 'NOT_EVALUATED', 'RETEST_REQUIRED')
  );
END $$;

CREATE TABLE IF NOT EXISTS test_criteria_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_request_id UUID NOT NULL UNIQUE REFERENCES test_requests(id) ON DELETE CASCADE,
  definition_version_id UUID NOT NULL REFERENCES test_definition_versions(id),
  criteria JSONB NOT NULL DEFAULT '[]'::jsonb,
  captured_by UUID REFERENCES users(id),
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS test_criteria_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_definition_id UUID NOT NULL REFERENCES test_definitions(id) ON DELETE CASCADE,
  definition_version_id UUID REFERENCES test_definition_versions(id),
  site_id UUID REFERENCES sites(id) ON DELETE CASCADE,
  material_type_id UUID REFERENCES material_types(id),
  parameter_code VARCHAR(100) NOT NULL,
  criterion JSONB NOT NULL,
  reason TEXT NOT NULL,
  source_reference TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'RETIRED')),
  created_by UUID REFERENCES users(id),
  approved_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS test_criteria_override_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  override_id UUID NOT NULL REFERENCES test_criteria_overrides(id) ON DELETE CASCADE,
  action VARCHAR(30) NOT NULL,
  previous_value JSONB,
  new_value JSONB,
  reason TEXT,
  actor_id UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_test_criteria_overrides_lookup
  ON test_criteria_overrides(test_definition_id, site_id, material_type_id, parameter_code, status);
CREATE INDEX IF NOT EXISTS idx_test_request_snapshot_request
  ON test_criteria_snapshots(test_request_id);

INSERT INTO material_types (category_id, code, name, description)
SELECT c.id, v.code, v.name, v.description
FROM (VALUES
  ('CEMENT_SCM', 'FLY_ASH', 'Fly ash / SCM', 'Supplementary cementitious material; product specification is recorded per sample.'),
  ('CEMENT_SCM', 'SCM_OTHER', 'Other supplementary cementitious material', 'Describe the verified product specification.'),
  ('FINE_AGGREGATE', 'MANUFACTURED_SAND', 'Manufactured sand', 'Source and grading designation are recorded per sample.'),
  ('COARSE_AGGREGATE', 'RECYCLED_AGGREGATE', 'Recycled aggregate', 'Product and project specification are recorded per sample.'),
  ('FRESH_CONCRETE', 'FRESH_CONCRETE_MIX', 'Fresh concrete mix', 'Mix/grade and placement location are recorded per sample.'),
  ('HARDENED_CONCRETE', 'CONCRETE_CYLINDER', 'Concrete cylinder', 'Specimen dimensions and age are recorded per request.'),
  ('HARDENED_CONCRETE', 'CONCRETE_CORE', 'Concrete core', 'Core location, dimensions and test condition are recorded per request.'),
  ('REINFORCEMENT_STEEL', 'TMT_BAR', 'TMT bar', 'Grade, heat and mill certificate are recorded per sample.'),
  ('SOIL_EARTHWORK', 'EMBANKMENT', 'Embankment material', 'Layer, chainage and field compaction details are recorded per sample.'),
  ('SOIL_EARTHWORK', 'MOORUM', 'Moorum', 'Source and layer details are recorded per sample.'),
  ('BRICKS_MASONRY', 'BLOCK', 'Masonry block', 'Product class and source are recorded per sample.'),
  ('GROUT', 'CEMENTITIOUS_GROUT', 'Cementitious grout', 'Product/batch and mix details are recorded per sample.'),
  ('PIPES_FITTINGS', 'CULVERT', 'Culvert', 'Product dimensions and batch are recorded per sample.'),
  ('HYDRAULIC_COMPONENTS', 'WATERSTOP', 'Waterstop', 'Product batch and installation evidence are recorded per sample.'),
  ('HYDRAULIC_COMPONENTS', 'GATE_HOIST', 'Gate / hoist component', 'Component identity and inspection evidence are recorded per sample.')
) AS v(category_code, code, name, description)
JOIN material_categories c ON c.code = v.category_code
ON CONFLICT (code) DO NOTHING;

INSERT INTO test_definitions (code, name, description, material_family, verification_status, purpose, source_notes)
VALUES
  ('CEMENT_FINENESS', 'Cement fineness', 'Record fineness readings by the selected verified method.', 'CEMENT_SCM', 'NEEDS_VERIFICATION', 'Assess cement fineness after method and product specification verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('CEMENT_CONSISTENCY', 'Cement standard consistency', 'Record consistency readings by the selected verified method.', 'CEMENT_SCM', 'NEEDS_VERIFICATION', 'Determine standard consistency after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('CEMENT_SETTING_TIME', 'Cement setting time', 'Record initial and final setting observations.', 'CEMENT_SCM', 'NEEDS_VERIFICATION', 'Record setting time results after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('CEMENT_SPECIFIC_GRAVITY', 'Cement specific gravity / density', 'Record density or specific gravity observations.', 'CEMENT_SCM', 'NEEDS_VERIFICATION', 'Record the applicable product property after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('SCM_CHEMICAL_COMPOSITION', 'SCM chemical composition', 'Record applicable chemical composition parameters.', 'CEMENT_SCM', 'NEEDS_VERIFICATION', 'Record product chemistry after the applicable specification is verified.', 'Product standard, edition, method and acceptance requirement require verification.'),
  ('AGGREGATE_MATERIAL_FINER', 'Material finer than specified sieve', 'Record mass and percentage passing the selected sieve.', 'FINE_AGGREGATE', 'NEEDS_VERIFICATION', 'Calculate material finer after method and sieve requirement verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('AGGREGATE_SPECIFIC_GRAVITY', 'Aggregate specific gravity', 'Record density and mass observations.', 'COARSE_AGGREGATE', 'NEEDS_VERIFICATION', 'Calculate specific gravity after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('AGGREGATE_BULK_DENSITY', 'Aggregate bulk density and voids', 'Record container, aggregate and volume observations.', 'COARSE_AGGREGATE', 'NEEDS_VERIFICATION', 'Calculate bulk density and voids after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('SAND_BULKING', 'Bulking of sand and moisture', 'Record sand volume and moisture observations.', 'FINE_AGGREGATE', 'NEEDS_VERIFICATION', 'Calculate bulking after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('AGGREGATE_CRUSHING_VALUE', 'Aggregate crushing value', 'Record crushing test readings.', 'COARSE_AGGREGATE', 'NEEDS_VERIFICATION', 'Calculate crushing value after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('AGGREGATE_IMPACT_VALUE', 'Aggregate impact value', 'Record impact test readings.', 'COARSE_AGGREGATE', 'NEEDS_VERIFICATION', 'Calculate impact value after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('AGGREGATE_ABRASION', 'Los Angeles abrasion', 'Record abrasion test readings.', 'COARSE_AGGREGATE', 'NEEDS_VERIFICATION', 'Calculate abrasion value after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('AGGREGATE_FLAKINESS_ELONGATION', 'Flakiness and elongation indices', 'Record dimensional fraction readings.', 'COARSE_AGGREGATE', 'NEEDS_VERIFICATION', 'Calculate indices after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('CONCRETE_COMPACTION_FACTOR', 'Concrete compaction factor', 'Record fresh concrete apparatus readings.', 'FRESH_CONCRETE', 'NEEDS_VERIFICATION', 'Calculate compaction factor after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('CONCRETE_VEE_BEE', 'Concrete Vee-Bee consistency', 'Record Vee-Bee time and observations.', 'FRESH_CONCRETE', 'NEEDS_VERIFICATION', 'Record workability after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('CONCRETE_DENSITY_TEMPERATURE_AIR', 'Fresh concrete density, temperature and air', 'Record fresh concrete condition readings.', 'FRESH_CONCRETE', 'NEEDS_VERIFICATION', 'Record fresh concrete properties after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('CONCRETE_FLEXURAL_STRENGTH', 'Concrete flexural strength', 'Record beam dimensions and failure load.', 'HARDENED_CONCRETE', 'NEEDS_VERIFICATION', 'Calculate flexural strength after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('CONCRETE_SPLIT_TENSILE', 'Concrete split tensile strength', 'Record cylinder dimensions and failure load.', 'HARDENED_CONCRETE', 'NEEDS_VERIFICATION', 'Calculate split tensile strength after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('CONCRETE_REBOUND_HAMMER', 'Concrete rebound hammer', 'Record rebound readings and locations.', 'HARDENED_CONCRETE', 'NEEDS_VERIFICATION', 'Record non-destructive observations after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('CONCRETE_UPV', 'Concrete ultrasonic pulse velocity', 'Record path length and transit time.', 'HARDENED_CONCRETE', 'NEEDS_VERIFICATION', 'Calculate pulse velocity after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('CONCRETE_WATER_PENETRATION', 'Concrete water penetration / permeability', 'Record penetration depth or applicable readings.', 'HARDENED_CONCRETE', 'NEEDS_VERIFICATION', 'Record durability property after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('STEEL_DIMENSIONS_MASS', 'Steel diameter, dimensions and mass per metre', 'Record dimensional and mass traceability readings.', 'REINFORCEMENT_STEEL', 'NEEDS_VERIFICATION', 'Assess product dimensions after specification verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('STEEL_YIELD_TENSILE', 'Steel yield and tensile strength', 'Record yield/proof and tensile observations.', 'REINFORCEMENT_STEEL', 'NEEDS_VERIFICATION', 'Record mechanical properties after specification verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('STEEL_ELONGATION', 'Steel elongation', 'Record gauge length and elongation.', 'REINFORCEMENT_STEEL', 'NEEDS_VERIFICATION', 'Record elongation after specification verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('STEEL_BEND_REBEND', 'Steel bend and rebend', 'Record bend/rebend observations.', 'REINFORCEMENT_STEEL', 'NEEDS_VERIFICATION', 'Record qualitative result after specification verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('SOIL_SIEVE_ANALYSIS', 'Soil sieve analysis', 'Record sieve fractions and grading calculations.', 'SOIL_EARTHWORK', 'NEEDS_VERIFICATION', 'Calculate grading after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('SOIL_ATTERBERG_LIMITS', 'Soil liquid limit, plastic limit and PI', 'Record Atterberg limit readings.', 'SOIL_EARTHWORK', 'NEEDS_VERIFICATION', 'Calculate plasticity index after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('SOIL_SPECIFIC_GRAVITY', 'Soil specific gravity', 'Record pycnometer or applicable readings.', 'SOIL_EARTHWORK', 'NEEDS_VERIFICATION', 'Calculate specific gravity after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('SOIL_PROCTOR', 'Soil Proctor MDD and OMC', 'Record compaction curve readings and derived MDD/OMC.', 'SOIL_EARTHWORK', 'NEEDS_VERIFICATION', 'Calculate MDD/OMC after method and energy verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('SOIL_FIELD_DENSITY', 'Soil field density and moisture', 'Record field density readings.', 'SOIL_EARTHWORK', 'NEEDS_VERIFICATION', 'Calculate field dry density after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('SOIL_CBR', 'Soil California Bearing Ratio', 'Record penetration and load readings.', 'SOIL_EARTHWORK', 'NEEDS_VERIFICATION', 'Calculate CBR after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('WATER_PH', 'Construction water pH', 'Record pH readings.', 'CONSTRUCTION_WATER', 'NEEDS_VERIFICATION', 'Record water chemistry after applicable specification verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('WATER_CHLORIDE_SULPHATE', 'Construction water chloride and sulphate', 'Record chloride and sulphate readings.', 'CONSTRUCTION_WATER', 'NEEDS_VERIFICATION', 'Record water chemistry after applicable specification verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('BRICK_DIMENSIONS', 'Brick / masonry dimensions and tolerances', 'Record dimensional and warpage readings.', 'BRICKS_MASONRY', 'NEEDS_VERIFICATION', 'Assess product dimensions after specification verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('BRICK_WATER_ABSORPTION', 'Brick / masonry water absorption', 'Record dry and saturated masses.', 'BRICKS_MASONRY', 'NEEDS_VERIFICATION', 'Calculate absorption after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('BRICK_EFFLORESCENCE', 'Brick / masonry efflorescence', 'Record qualitative efflorescence result.', 'BRICKS_MASONRY', 'NEEDS_VERIFICATION', 'Record qualitative result after specification verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('STONE_COMPRESSIVE', 'Natural stone compressive strength', 'Record stone specimen dimensions and failure load.', 'NATURAL_STONE', 'NEEDS_VERIFICATION', 'Calculate strength after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('STONE_SPECIFIC_GRAVITY', 'Natural stone specific gravity / density', 'Record mass and volume observations.', 'NATURAL_STONE', 'NEEDS_VERIFICATION', 'Calculate property after method verification.', 'IS family, edition, method and acceptance requirement require verification.'),
  ('GROUT_DENSITY_BLEEDING', 'Grout density and bleeding', 'Record grout density and bleeding observations.', 'GROUT', 'NEEDS_VERIFICATION', 'Record grout property after method verification.', 'Product standard, edition, method and acceptance requirement require verification.'),
  ('GROUT_SETTING_STRENGTH', 'Grout setting time and strength', 'Record grout setting and strength observations.', 'GROUT', 'NEEDS_VERIFICATION', 'Record grout property after method verification.', 'Product standard, edition, method and acceptance requirement require verification.'),
  ('GROUT_INJECTION_RECORD', 'Grout injection record', 'Record pressure, quantity, stages and termination.', 'GROUT', 'NEEDS_VERIFICATION', 'Record site grouting evidence against the approved procedure.', 'Approved project procedure and acceptance criteria require verification.'),
  ('ADMIXTURE_PROPERTIES', 'Concrete admixture properties', 'Record product and compatibility observations.', 'ADMIXTURE', 'NEEDS_VERIFICATION', 'Record admixture properties after product specification verification.', 'Product standard, edition, method and acceptance requirement require verification.'),
  ('PIPE_DIMENSION_VISUAL', 'Pipe / culvert / fitting dimensions and visual inspection', 'Record product dimensions and visual observations.', 'PIPES_FITTINGS', 'NEEDS_VERIFICATION', 'Assess product after specification verification.', 'Product standard, edition, method and acceptance requirement require verification.'),
  ('HYDRAULIC_COMPONENT_TRACEABILITY', 'Hydraulic component traceability and inspection', 'Record gates, hoists, waterstops and component evidence.', 'HYDRAULIC_COMPONENTS', 'NEEDS_VERIFICATION', 'Record product and installation evidence against approved documents.', 'Product standard, edition, method and acceptance requirement require verification.')
ON CONFLICT (code) DO NOTHING;

UPDATE test_definitions SET test_scope = CASE
  WHEN code IN ('CONCRETE_REBOUND_HAMMER', 'CONCRETE_UPV', 'CONCRETE_WATER_PENETRATION', 'GROUT_INJECTION_RECORD', 'HYDRAULIC_COMPONENT_TRACEABILITY') THEN 'FIELD'
  ELSE test_scope
END
WHERE definition_kind = 'PREDEFINED';

INSERT INTO test_definition_versions (test_definition_id, version_no, status, source_notes)
SELECT d.id, 1, d.verification_status, d.source_notes
FROM test_definitions d
WHERE NOT EXISTS (
  SELECT 1 FROM test_definition_versions v WHERE v.test_definition_id = d.id AND v.version_no = 1
);

INSERT INTO test_definition_materials (test_definition_id, material_category_id)
SELECT d.id, c.id
FROM test_definitions d
JOIN material_categories c ON c.code = d.material_family
ON CONFLICT DO NOTHING;
