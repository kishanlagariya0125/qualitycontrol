-- Add the total sample mass needed by the aggregate grading calculation.
-- This is additive and keeps existing request/result history intact.
INSERT INTO test_definition_parameters (
  definition_version_id, code, name, description, input_type, dimension,
  reference_unit, accepted_units, is_required, sort_order
)
SELECT v.id, 'total_mass', 'Total sample mass',
  'Total mass used as the denominator for grading percentages.', 'NUMBER', 'MASS',
  'kg', '["kg","g"]'::jsonb, TRUE, 3
FROM test_definitions d
JOIN test_definition_versions v ON v.test_definition_id = d.id
WHERE d.code = 'AGGREGATE_GRADING'
  AND v.version_no = (SELECT MAX(v2.version_no) FROM test_definition_versions v2 WHERE v2.test_definition_id = d.id)
ON CONFLICT (definition_version_id, code) DO NOTHING;
