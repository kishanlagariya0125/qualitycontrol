import fs from 'node:fs';
import path from 'node:path';
import { Pool } from 'pg';

function loadLocalEnv() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) throw new Error('.env.local is required to seed the research catalogue.');
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([\w.-]+)\s*=\s*(.*)$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
  }
}

loadLocalEnv();
const sourcePath = process.argv[2] || path.join('C:', 'Users', 'Admin', 'Downloads', 'NWRWSKD_QC_Research_Catalogue.md');
if (!fs.existsSync(sourcePath)) throw new Error(`Catalogue not found: ${sourcePath}`);

const categoryBySection = {
  A: 'CEMENT_SCM', B: 'FINE_AGGREGATE', C: 'FRESH_CONCRETE', D: 'HARDENED_CONCRETE',
  E: 'REINFORCEMENT_STEEL', F: 'SOIL_EARTHWORK', G: 'CONSTRUCTION_WATER', H: 'BRICKS_MASONRY',
  I: 'NATURAL_STONE', J: 'GROUT', K: 'ADMIXTURE', L: 'HYDRAULIC_COMPONENTS',
};

function clean(value) {
  return value.replace(/<br\s*\/?>/gi, ' ').replace(/\s+/g, ' ').trim();
}

function parseRows(markdown) {
  let section = '';
  const rows = [];
  for (const line of markdown.split(/\r?\n/)) {
    const sectionMatch = line.match(/^##\s+([A-L])\./);
    if (sectionMatch) section = sectionMatch[1];
    if (!/^\|\s*[A-L]\d+\s*\|/.test(line)) continue;
    const cells = line.split('|').slice(1, -1).map((cell) => clean(cell));
    if (cells.length < 7) continue;
    const idMatch = cells[0].match(/^([A-L])(\d+)$/);
    if (!idMatch) continue;
    const status = (cells[5].match(/^(VSR|VPR|NV-C|NV|TG)/)?.[1] || 'NV');
    rows.push({
      id: cells[0], section: idMatch[1] || section, number: Number(idMatch[2]),
      testSpec: cells[1], method: cells[2], criterionText: cells[3], ruleType: cells[4],
      evidenceStatus: status, originalStatus: cells[5], parameterCount: Number(cells[6].match(/^\d+/)?.[0] || 0),
    });
  }
  return rows;
}

function supportedUnit(testSpec) {
  const candidates = [
    ['kg/m3', /kg\s*\/\s*m[³3]/i], ['g/cm3', /g\s*\/\s*cm[³3]/i], ['MPa', /\bMPa\b/i],
    ['kPa', /\bkPa\b/i], ['mm', /\bmm\b/i], ['cm', /\bcm\b/i], ['m2', /m[²2]/i],
    ['kg', /\bkg\b/i], ['g', /\bg\b/i], ['%', /%/],
  ];
  return candidates.find(([, pattern]) => pattern.test(testSpec))?.[0] || null;
}

function formulaFor(row) {
  const text = `${row.id} ${row.testSpec}`.toLowerCase();
  if (text.includes('moisture content')) return 'MOISTURE_CONTENT';
  if (text.includes('sieve analysis') || text.includes('grain-size analysis')) return 'GRADING_PERCENTAGES';
  if (text.includes('water absorption')) return 'WATER_ABSORPTION';
  if (text.includes('bulk density')) return 'BULK_DENSITY';
  if (text.includes('compressive strength') && text.includes('load')) return 'COMPRESSIVE_STRENGTH_LOAD_AREA';
  if (text.includes('relative compaction')) return 'RELATIVE_COMPACTION';
  return null;
}

function formulaInputs(formula, count) {
  const names = {
    MOISTURE_CONTENT: ['Wet mass', 'Dry mass'],
    GRADING_PERCENTAGES: ['Retained mass', 'Total mass'],
    WATER_ABSORPTION: ['Dry mass', 'Saturated mass'],
    BULK_DENSITY: ['Mass', 'Volume'],
    COMPRESSIVE_STRENGTH_LOAD_AREA: ['Failure load', 'Loaded area'],
    RELATIVE_COMPACTION: ['Field dry density', 'Maximum dry density'],
  }[formula] || [];
  return names.slice(0, count);
}

function parsedRule(row) {
  if (!['VSR', 'VPR'].includes(row.evidenceStatus)) return { operator: null, minimum: null, maximum: null };
  const rule = row.ruleType.toUpperCase();
  const minMatch = row.criterionText.match(/(?:≥|>=|at least)\s*([0-9]+(?:\.[0-9]+)?)/i);
  const maxMatch = row.criterionText.match(/(?:≤|<=|at most)\s*([0-9]+(?:\.[0-9]+)?)/i);
  const rangeMatch = row.criterionText.match(/\b([0-9]+(?:\.[0-9]+)?)\s*[–-]\s*([0-9]+(?:\.[0-9]+)?)\b/);
  if (['RNG', 'RANGE', 'TOL'].includes(rule) && rangeMatch) return { operator: 'BETWEEN', minimum: Number(rangeMatch[1]), maximum: Number(rangeMatch[2]) };
  if (['MIN', 'RNG/MIN'].includes(rule) && minMatch) return { operator: 'MIN', minimum: Number(minMatch[1]), maximum: null };
  if (rule === 'MAX' && maxMatch) return { operator: 'MAX', minimum: null, maximum: Number(maxMatch[1]) };
  return { operator: null, minimum: null, maximum: null };
}

function parameterRows(row, formula) {
  const count = row.parameterCount;
  const specialNames = formulaInputs(formula, count);
  const unit = supportedUnit(row.testSpec);
  const inputType = row.ruleType === 'CHK' ? 'TEXT' : 'NUMBER';
  return Array.from({ length: count }, (_, index) => {
    const specialName = specialNames[index];
    const name = specialName || `Catalogue input ${index + 1}`;
    const code = specialName ? specialName.toLowerCase().replaceAll(' ', '_') : `catalogue_input_${index + 1}`;
    return {
      code, name, description: index === 0 ? row.testSpec : 'See the preserved catalogue input specification.',
      input_type: inputType, reference_unit: unit, accepted_units: unit ? [unit] : [],
      is_required: true, formula_key: formula && specialName ? formula : null, formula_version: formula && specialName ? '1' : null,
      sort_order: index, parameter_role: specialName ? 'INPUT' : 'CATALOGUE_INPUT',
    };
  });
}

const rows = parseRows(fs.readFileSync(sourcePath, 'utf8'));
if (rows.length !== 204) throw new Error(`Expected 204 catalogue rows, found ${rows.length}.`);

const seedRows = rows.map((row) => {
  const formula = formulaFor(row);
  const parsed = parsedRule(row);
  return {
    catalogue_id: row.id, section_code: row.section, material_family: categoryBySection[row.section],
    test_spec: row.testSpec, method_reference: row.method, criterion_text: row.criterionText,
    rule_type: row.ruleType, evidence_status: row.evidenceStatus, original_status: row.originalStatus,
    parameter_count: row.parameterCount, formula_key: formula, formula_version: formula ? '1' : null,
    test_scope: row.section === 'L' ? 'FIELD' : 'LABORATORY',
    source_notes: `Original catalogue criterion: ${row.criterionText}\nOriginal rule: ${row.ruleType}\nOriginal status: ${row.originalStatus}`,
    parameters: parameterRows(row, formula), criterion_code: parameterRows(row, formula)[0]?.code || 'catalogue_result',
    operator: parsed.operator, minimum: parsed.minimum, maximum: parsed.maximum, unit: supportedUnit(row.testSpec),
  };
});

const pool = new Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 30000, keepAlive: true });
const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query(`CREATE TEMP TABLE seed_catalogue_rows (
    catalogue_id text, section_code text, material_family text, test_spec text, method_reference text,
    criterion_text text, rule_type text, evidence_status text, original_status text, parameter_count integer,
    formula_key text, formula_version text, test_scope text, source_notes text, parameters jsonb,
    criterion_code text, operator text, minimum numeric, maximum numeric, unit text
  ) ON COMMIT DROP`);
  await client.query(`INSERT INTO seed_catalogue_rows SELECT * FROM jsonb_to_recordset($1::jsonb) AS rows(
    catalogue_id text, section_code text, material_family text, test_spec text, method_reference text,
    criterion_text text, rule_type text, evidence_status text, original_status text, parameter_count integer,
    formula_key text, formula_version text, test_scope text, source_notes text, parameters jsonb,
    criterion_code text, operator text, minimum numeric, maximum numeric, unit text)`, [JSON.stringify(seedRows)]);
  await client.query(`INSERT INTO test_definitions
    (code, name, description, material_family, verification_status, method_reference, purpose, formula_key, formula_version,
     source_notes, definition_kind, test_scope, catalogue_id, evidence_status)
    SELECT 'CAT_' || catalogue_id, left(test_spec, 250), 'Research catalogue test ' || catalogue_id, material_family, 'NEEDS_VERIFICATION',
      method_reference, 'Catalogue entry; confirm applicable project material/grade and method before compliance use.',
      formula_key, formula_version, source_notes, 'PREDEFINED', test_scope, catalogue_id, evidence_status
    FROM seed_catalogue_rows
    ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description,
      material_family = EXCLUDED.material_family, method_reference = EXCLUDED.method_reference,
      formula_key = EXCLUDED.formula_key, formula_version = EXCLUDED.formula_version,
      source_notes = EXCLUDED.source_notes, catalogue_id = EXCLUDED.catalogue_id,
      evidence_status = EXCLUDED.evidence_status, updated_at = NOW()`);
  await client.query(`INSERT INTO test_definition_materials (test_definition_id, material_category_id)
    SELECT d.id, c.id FROM seed_catalogue_rows r JOIN test_definitions d ON d.catalogue_id = r.catalogue_id
    JOIN material_categories c ON c.code = r.material_family ON CONFLICT DO NOTHING`);
  await client.query(`INSERT INTO test_definition_versions (test_definition_id, version_no, status, parameter_schema, acceptance_schema, source_notes)
    SELECT d.id, 1, 'NEEDS_VERIFICATION', '[]'::jsonb, '[]'::jsonb, 'Imported from catalogue ' || r.catalogue_id
    FROM seed_catalogue_rows r JOIN test_definitions d ON d.catalogue_id = r.catalogue_id
    ON CONFLICT (test_definition_id, version_no) DO UPDATE SET source_notes = EXCLUDED.source_notes`);
  await client.query(`INSERT INTO test_definition_parameters
    (definition_version_id, code, name, description, input_type, reference_unit, accepted_units,
     is_required, formula_key, formula_version, sort_order, parameter_role)
    SELECT v.id, p.code, p.name, p.description, p.input_type, p.reference_unit, p.accepted_units::jsonb,
      p.is_required, p.formula_key, p.formula_version, p.sort_order, p.parameter_role
    FROM seed_catalogue_rows r JOIN test_definitions d ON d.catalogue_id = r.catalogue_id
    JOIN test_definition_versions v ON v.test_definition_id = d.id AND v.version_no = 1
    CROSS JOIN LATERAL jsonb_to_recordset(r.parameters) AS p(code text, name text, description text, input_type text,
      reference_unit text, accepted_units jsonb, is_required boolean, formula_key text, formula_version text,
      sort_order integer, parameter_role text)
    ON CONFLICT (definition_version_id, code) DO UPDATE SET name = EXCLUDED.name,
      description = EXCLUDED.description, input_type = EXCLUDED.input_type,
      reference_unit = EXCLUDED.reference_unit, accepted_units = EXCLUDED.accepted_units,
      formula_key = EXCLUDED.formula_key, formula_version = EXCLUDED.formula_version,
      sort_order = EXCLUDED.sort_order, parameter_role = EXCLUDED.parameter_role`);
  await client.query(`INSERT INTO acceptance_rules
    (definition_version_id, code, name, verification_status, operator, rule_config, source_reference,
     sort_order, evidence_status, rule_type, source_type, criterion_version, original_rule_config)
    SELECT v.id, r.criterion_code, 'Catalogue ' || r.catalogue_id || ' acceptance criterion',
      CASE WHEN r.evidence_status IN ('VSR', 'VPR') THEN 'VERIFIED' ELSE 'NEEDS_VERIFICATION' END,
      r.operator, jsonb_build_object('minimum', r.minimum, 'maximum', r.maximum, 'unit', r.unit, 'criterionText', r.criterion_text),
      r.method_reference, 0, r.evidence_status, r.rule_type, 'STANDARD', 1,
      jsonb_build_object('minimum', r.minimum, 'maximum', r.maximum, 'unit', r.unit, 'criterionText', r.criterion_text)
    FROM seed_catalogue_rows r JOIN test_definitions d ON d.catalogue_id = r.catalogue_id
    JOIN test_definition_versions v ON v.test_definition_id = d.id AND v.version_no = 1
    ON CONFLICT (definition_version_id, code) DO UPDATE SET name = EXCLUDED.name,
      verification_status = EXCLUDED.verification_status, operator = EXCLUDED.operator,
      rule_config = EXCLUDED.rule_config, source_reference = EXCLUDED.source_reference,
      evidence_status = EXCLUDED.evidence_status, rule_type = EXCLUDED.rule_type,
      criterion_version = EXCLUDED.criterion_version, original_rule_config = EXCLUDED.original_rule_config`);
  await client.query(`INSERT INTO research_catalogue_tests
    (catalogue_id, section_code, test_definition_id, definition_version_id, input_spec, method_reference,
     criterion_text, rule_type, evidence_status, original_status, parameter_count)
    SELECT r.catalogue_id, r.section_code, d.id, v.id, r.test_spec, r.method_reference,
      r.criterion_text, r.rule_type, r.evidence_status, r.original_status, r.parameter_count
    FROM seed_catalogue_rows r JOIN test_definitions d ON d.catalogue_id = r.catalogue_id
    JOIN test_definition_versions v ON v.test_definition_id = d.id AND v.version_no = 1
    ON CONFLICT (catalogue_id) DO UPDATE SET section_code = EXCLUDED.section_code,
      test_definition_id = EXCLUDED.test_definition_id, definition_version_id = EXCLUDED.definition_version_id,
      input_spec = EXCLUDED.input_spec, method_reference = EXCLUDED.method_reference,
      criterion_text = EXCLUDED.criterion_text, rule_type = EXCLUDED.rule_type,
      evidence_status = EXCLUDED.evidence_status, original_status = EXCLUDED.original_status,
      parameter_count = EXCLUDED.parameter_count, imported_at = NOW()`);
  await client.query('COMMIT');
  const counts = await client.query('SELECT count(*)::int AS tests, coalesce(sum(parameter_count), 0)::int AS parameter_slots FROM research_catalogue_tests');
  console.log(JSON.stringify(counts.rows[0]));
} catch (error) {
  await client.query('ROLLBACK').catch(() => undefined);
  throw error;
} finally {
  client.release();
  await pool.end();
}
