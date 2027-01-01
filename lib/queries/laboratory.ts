import { getMany, getOne, transaction } from '@/lib/db';
import { LabCriterion, LabParameter, LabReportRequest, LabSample, LabTestRequest, MaterialCategory, MaterialType, Site, SiteVisit, TestDefinition } from '@/lib/types';
import { calculate, CalculationKey } from '@/lib/lab/calculations';
import { convertUnit, isSupportedUnit } from '@/lib/lab/units';
import { evaluateAcceptance } from '@/lib/lab/acceptance';

export interface LabCatalogue {
  categories: MaterialCategory[];
  materialTypes: MaterialType[];
  definitions: TestDefinition[];
}

export async function getLabDefinitionConfiguration(definitionId: string) {
  const definition = await getOne<TestDefinition & { version_id: string; version_no: number }>(`SELECT d.*, v.id AS version_id, v.version_no,
      rc.input_spec AS catalogue_input_spec, rc.criterion_text AS catalogue_criterion_text,
      rc.rule_type AS catalogue_rule_type, rc.parameter_count AS catalogue_parameter_count,
      rc.original_status AS catalogue_original_status,
      bw.group_name AS book_group_name, bw.methods AS book_methods, bw.parameters AS book_parameters,
      bw.report_template AS book_report_template
    FROM test_definitions d JOIN test_definition_versions v ON v.test_definition_id = d.id
    LEFT JOIN research_catalogue_tests rc ON rc.test_definition_id = d.id
    LEFT JOIN book_test_workflows bw ON bw.code = d.book_workflow_code
    WHERE d.id = $1 AND v.version_no = (SELECT MAX(v2.version_no) FROM test_definition_versions v2 WHERE v2.test_definition_id = d.id)`, [definitionId]);
  if (!definition) return null;
  const [parameters, criteria] = await Promise.all([
    getMany<LabParameter>('SELECT * FROM test_definition_parameters WHERE definition_version_id = $1 ORDER BY sort_order, name', [definition.version_id]),
    getMany<LabCriterion>(`SELECT ar.id, ar.code AS "parameterCode", ar.name, ar.operator,
        NULLIF(ar.rule_config->>'unit', '') AS unit, NULLIF(ar.rule_config->>'minimum', '')::numeric AS minimum,
        NULLIF(ar.rule_config->>'maximum', '')::numeric AS maximum, ar.rule_config->>'expectedText' AS "expectedText",
        (ar.verification_status IN ('VERIFIED', 'APPROVED')) AS verified, ar.source_reference AS "sourceReference",
        ar.verification_status AS status, ar.source_type AS "sourceType", ar.evidence_status AS "evidenceStatus",
        ar.rule_type AS "ruleType", ar.criterion_version AS "criterionVersion",
        ar.rule_config->>'criterionText' AS "criterionText"
      FROM acceptance_rules ar WHERE ar.definition_version_id = $1 AND ar.verification_status <> 'RETIRED'
      ORDER BY ar.sort_order, ar.name`, [definition.version_id]),
  ]);
  return { definition, parameters, criteria };
}
export async function getLabCatalogue(): Promise<LabCatalogue> {
  const [categories, materialTypes, definitions] = await Promise.all([
    getMany<MaterialCategory>('SELECT * FROM material_categories WHERE is_active = TRUE ORDER BY sort_order, name'),
    getMany<MaterialType>(`SELECT mt.*, mc.name AS category_name
      FROM material_types mt JOIN material_categories mc ON mc.id = mt.category_id
      WHERE mt.is_active = TRUE ORDER BY mc.sort_order, mt.name`),
    getMany<TestDefinition>(`SELECT d.*, v.id AS version_id, v.version_no,
        rc.input_spec AS catalogue_input_spec, rc.criterion_text AS catalogue_criterion_text,
        rc.rule_type AS catalogue_rule_type, rc.parameter_count AS catalogue_parameter_count,
        rc.original_status AS catalogue_original_status,
        bw.group_name AS book_group_name, bw.methods AS book_methods, bw.parameters AS book_parameters,
        bw.report_template AS book_report_template
      FROM test_definitions d
      JOIN test_definition_versions v ON v.test_definition_id = d.id
      LEFT JOIN research_catalogue_tests rc ON rc.test_definition_id = d.id
      LEFT JOIN book_test_workflows bw ON bw.code = d.book_workflow_code
      WHERE d.is_active = TRUE AND v.status <> 'RETIRED'
      AND v.version_no = (SELECT MAX(v2.version_no) FROM test_definition_versions v2 WHERE v2.test_definition_id = d.id)
      ORDER BY d.material_family, d.name`),
  ]);
  return { categories, materialTypes, definitions };
}

export async function getLabRequests(siteId?: string, limit = 100, visitId?: string): Promise<LabTestRequest[]> {
  return getMany<LabTestRequest>(`SELECT r.*, s.sample_code, s.material_description,
      d.name AS test_name, d.code AS test_code, d.verification_status, d.evidence_status,
      bw.group_name AS book_group_name, bw.methods AS book_methods, bw.report_template AS book_report_template,
      si.site_name, si.site_code, v.visit_number
    FROM test_requests r
    JOIN material_samples s ON s.id = r.sample_id
    JOIN test_definition_versions dv ON dv.id = r.definition_version_id
    JOIN test_definitions d ON d.id = dv.test_definition_id
    LEFT JOIN book_test_workflows bw ON bw.code = d.book_workflow_code
    JOIN sites si ON si.id = r.site_id
    LEFT JOIN site_visits v ON v.id = r.visit_id
    WHERE ($1::uuid IS NULL OR r.site_id = $1::uuid)
      AND ($3::uuid IS NULL OR r.visit_id = $3::uuid)
    ORDER BY r.created_at DESC LIMIT $2`, [siteId || null, limit, visitId || null]);
}

export async function getLabReportRequests(visitId: string): Promise<LabReportRequest[]> {
  return getMany<LabReportRequest>(`SELECT r.*, s.sample_code, s.material_description,
      d.name AS test_name, d.code AS test_code, d.verification_status, d.evidence_status,
      bw.group_name AS book_group_name, bw.methods AS book_methods, bw.report_template AS book_report_template,
      si.site_name, si.site_code, v.visit_number,
      COALESCE((SELECT jsonb_agg(to_jsonb(o) ORDER BY o.parameter_code, o.revision_no, o.created_at)
        FROM test_observations o WHERE o.test_request_id = r.id), '[]'::jsonb) AS readings,
      COALESCE((SELECT criteria FROM test_criteria_snapshots cs WHERE cs.test_request_id = r.id), '[]'::jsonb) AS criteria,
      (SELECT jsonb_build_object('formulaKey', c.formula_key, 'formulaVersion', c.formula_version,
        'inputs', c.inputs, 'outputs', c.outputs, 'breakdown', c.calculation_breakdown)
        FROM test_calculations c WHERE c.test_request_id = r.id ORDER BY c.calculated_at DESC LIMIT 1) AS calculation,
      (SELECT jsonb_build_object('status', e.status, 'results', e.results, 'remarks', e.remarks, 'evaluatedAt', e.evaluated_at,
        'confidenceLevel', e.confidence_level, 'confidenceReason', e.confidence_reason, 'correctionReason', e.correction_reason)
        FROM test_evaluations e WHERE e.test_request_id = r.id ORDER BY e.evaluated_at DESC LIMIT 1) AS evaluation
    FROM test_requests r
    JOIN material_samples s ON s.id = r.sample_id
    JOIN test_definition_versions dv ON dv.id = r.definition_version_id
    JOIN test_definitions d ON d.id = dv.test_definition_id
    LEFT JOIN book_test_workflows bw ON bw.code = d.book_workflow_code
    JOIN sites si ON si.id = r.site_id
    LEFT JOIN site_visits v ON v.id = r.visit_id
    WHERE r.visit_id = $1
    ORDER BY r.created_at DESC`, [visitId]);
}

export async function getLabSamples(siteId?: string, limit = 100): Promise<LabSample[]> {
  return getMany<LabSample>(`SELECT s.*, si.site_name, si.site_code, v.visit_number, mt.name AS material_type_name
    FROM material_samples s
    JOIN sites si ON si.id = s.site_id
    LEFT JOIN site_visits v ON v.id = s.visit_id
    LEFT JOIN material_types mt ON mt.id = s.material_type_id
    WHERE ($1::uuid IS NULL OR s.site_id = $1::uuid)
    ORDER BY s.created_at DESC LIMIT $2`, [siteId || null, limit]);
}

export async function getLabRequestById(requestId: string): Promise<LabTestRequest | null> {
  return getOne<LabTestRequest>(`SELECT r.*, s.sample_code, s.material_description, s.grade_or_class,
      d.name AS test_name, d.code AS test_code, d.verification_status, d.evidence_status, d.description AS test_description,
      bw.group_name AS book_group_name, bw.methods AS book_methods, bw.report_template AS book_report_template,
      d.formula_key, d.formula_version, si.site_name, si.site_code, v.visit_number
    FROM test_requests r
    JOIN material_samples s ON s.id = r.sample_id
    JOIN test_definition_versions dv ON dv.id = r.definition_version_id
    JOIN test_definitions d ON d.id = dv.test_definition_id
    LEFT JOIN book_test_workflows bw ON bw.code = d.book_workflow_code
    JOIN sites si ON si.id = r.site_id
    LEFT JOIN site_visits v ON v.id = r.visit_id
    WHERE r.id = $1`, [requestId]);
}

export async function getLabParameters(requestId: string) {
  return getMany<LabParameter>(`SELECT p.* FROM test_definition_parameters p
    JOIN test_requests r ON r.definition_version_id = p.definition_version_id
    WHERE r.id = $1 ORDER BY p.sort_order, p.name`, [requestId]);
}

export async function getLabCriteria(requestId: string): Promise<LabCriterion[]> {
  return getMany<LabCriterion>(`SELECT ar.id,
      ar.code AS "parameterCode", ar.name, ar.operator, ar.rule_config->>'unit' AS unit,
      NULLIF(ar.rule_config->>'minimum', '')::numeric AS minimum,
      NULLIF(ar.rule_config->>'maximum', '')::numeric AS maximum,
      ar.rule_config->>'expectedText' AS "expectedText",
      (ar.verification_status IN ('VERIFIED', 'APPROVED')) AS verified,
      ar.source_reference AS "sourceReference", ar.verification_status AS status,
      ar.source_type AS "sourceType", ar.evidence_status AS "evidenceStatus",
      ar.rule_type AS "ruleType", ar.criterion_version AS "criterionVersion",
      ar.rule_config->>'criterionText' AS "criterionText"
    FROM acceptance_rules ar
    JOIN test_requests r ON r.definition_version_id = ar.definition_version_id
    WHERE r.id = $1 AND ar.verification_status <> 'RETIRED'
    ORDER BY ar.sort_order, ar.name`, [requestId]);
}

export async function getLabCriteriaSnapshot(requestId: string): Promise<LabCriterion[]> {
  const row = await getOne<{ criteria: LabCriterion[] }>('SELECT criteria FROM test_criteria_snapshots WHERE test_request_id = $1', [requestId]);
  return row?.criteria || [];
}

export async function getLabObservations(requestId: string) {
  return getMany(`SELECT * FROM test_observations WHERE test_request_id = $1 ORDER BY parameter_code, revision_no DESC, created_at DESC`, [requestId]);
}

export async function getLabSites(): Promise<Site[]> {
  return getMany<Site>('SELECT * FROM sites ORDER BY site_name');
}

export async function getLabVisits(siteId?: string): Promise<SiteVisit[]> {
  return getMany<SiteVisit>(`SELECT id, site_id, visit_number, visit_date, purpose, status
    FROM site_visits WHERE ($1::uuid IS NULL OR site_id = $1::uuid)
    ORDER BY visit_date DESC, visit_number DESC LIMIT 250`, [siteId || null]);
}

export async function createLabSampleAndRequest(data: {
  siteId: string;
  visitId?: string;
  categoryId?: string;
  materialTypeId?: string;
  materialDescription: string;
  gradeOrClass?: string;
  sourceOrManufacturer?: string;
  supplier?: string;
  batchLotHeat?: string;
  samplingLocation?: string;
  chainage?: string;
  laboratory?: string;
  quantity?: number;
  quantityUnit?: string;
  conditionOnReceipt?: string;
  preparationNotes?: string;
  testDefinitionId: string;
  methodCode?: string;
  testDefinitionIds?: string[];
  methodCodes?: Record<string, string>;
  dueDate?: string;
  remarks?: string;
  actorId: string;
}) {
  return transaction(async (tx) => {
    if (data.visitId) {
      const visit = await tx.getOne<{ id: string }>('SELECT id FROM site_visits WHERE id = $1 AND site_id = $2', [data.visitId, data.siteId]);
      if (!visit) throw new Error('The selected visit does not belong to the selected site.');
    }
    const category = data.categoryId ? await tx.getOne<{ id: string; code: string }>('SELECT id, code FROM material_categories WHERE id = $1 AND is_active = TRUE', [data.categoryId]) : null;
    if (data.categoryId && !category) throw new Error('The selected material category is not available.');
    if (data.materialTypeId) {
      const materialType = await tx.getOne<{ id: string; category_id: string }>('SELECT id, category_id FROM material_types WHERE id = $1 AND is_active = TRUE', [data.materialTypeId]);
      if (!materialType || (data.categoryId && materialType.category_id !== data.categoryId)) throw new Error('The selected material type does not belong to the selected category.');
    }
    const definitionIds = Array.from(new Set((data.testDefinitionIds?.length ? data.testDefinitionIds : [data.testDefinitionId]).filter(Boolean)));
    const definitions = await tx.getMany<{ id: string; version_id: string; material_family: string | null }>(`SELECT d.id, v.id AS version_id, d.material_family
      FROM test_definitions d JOIN test_definition_versions v ON v.test_definition_id = d.id
      WHERE d.id = ANY($1::uuid[]) AND d.is_active = TRUE AND v.status <> 'RETIRED'
      AND v.version_no = (SELECT MAX(v2.version_no) FROM test_definition_versions v2 WHERE v2.test_definition_id = d.id)`, [definitionIds]);
    if (definitions.length !== definitionIds.length) throw new Error('One or more selected test definitions are not available.');
    if (category && definitions.some((definition) => definition.material_family && category.code !== definition.material_family)) throw new Error('One of the selected tests is not configured for this material category.');

    const sample = await tx.getOne<LabSample>(`INSERT INTO material_samples (
      site_id, visit_id, category_id, material_type_id, material_description, grade_or_class,
      source_or_manufacturer, supplier, batch_lot_heat, sampling_location, chainage, laboratory,
      quantity, quantity_unit, condition_on_receipt, preparation_notes, created_by, collected_by, received_by
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$17,$17)
    RETURNING *`, [
      data.siteId, data.visitId || null, data.categoryId || null, data.materialTypeId || null,
      data.materialDescription, data.gradeOrClass || null, data.sourceOrManufacturer || null,
      data.supplier || null, data.batchLotHeat || null, data.samplingLocation || null,
      data.chainage || null, data.laboratory || null, data.quantity ?? null, data.quantityUnit || null,
      data.conditionOnReceipt || null, data.preparationNotes || null, data.actorId,
    ]);
    if (!sample) throw new Error('Could not create material sample.');

    const requests: LabTestRequest[] = [];
    for (const definition of definitions) {
    const requestCode = `QC-REQ-${new Date().getUTCFullYear()}-${await tx.getOne<{ n: string }>("SELECT nextval('lab_request_number_seq')::text AS n").then((row) => String(row?.n || '0').padStart(6, '0'))}`;
    const request = await tx.getOne<LabTestRequest>(`INSERT INTO test_requests (
      request_code, site_id, visit_id, sample_id, definition_version_id, status, requested_by, laboratory, due_date, remarks, method_code
    ) VALUES ($1,$2,$3,$4,$5,'PENDING_TEST',$6,$7,$8,$9,$10) RETURNING *`, [
      requestCode, data.siteId, data.visitId || null, sample.id, definition.version_id, data.actorId,
      data.laboratory || null, data.dueDate || null, data.remarks || null, data.methodCodes?.[definition.id] || data.methodCode || null,
    ]);
    if (!request) throw new Error('Could not create test request.');
    requests.push(request);
    const criteria = await tx.getMany<LabCriterion>(`SELECT ar.code AS "parameterCode", ar.name, ar.operator,
        NULLIF(ar.rule_config->>'unit', '') AS unit,
        NULLIF(ar.rule_config->>'minimum', '')::numeric AS minimum,
        NULLIF(ar.rule_config->>'maximum', '')::numeric AS maximum,
        ar.rule_config->>'expectedText' AS "expectedText",
        (ar.verification_status IN ('VERIFIED', 'APPROVED')) AS verified,
        ar.source_reference AS "sourceReference", ar.source_type AS "sourceType",
        ar.evidence_status AS "evidenceStatus", ar.rule_type AS "ruleType",
        ar.criterion_version AS "criterionVersion", ar.rule_config->>'criterionText' AS "criterionText"
      FROM acceptance_rules ar WHERE ar.definition_version_id = $1 AND ar.verification_status <> 'RETIRED'
      ORDER BY ar.sort_order, ar.name`, [definition.version_id]);
    const snapshot = await tx.getOne<{ id: string }>(`INSERT INTO test_criteria_snapshots (test_request_id, definition_version_id, criteria, captured_by)
      VALUES ($1, $2, $3::jsonb, $4) RETURNING id`, [request.id, definition.version_id, JSON.stringify(criteria), data.actorId]);
    if (snapshot) await tx.query('UPDATE test_requests SET criteria_snapshot_id = $2 WHERE id = $1', [request.id, snapshot.id]);
    await tx.query(`INSERT INTO test_audit_log (entity_type, entity_id, action, after_state, actor_id)
      VALUES ('TEST_REQUEST', $1, 'CREATED', $2::jsonb, $3)`, [request.id, JSON.stringify({ sampleId: sample.id, status: request.status }), data.actorId]);
    }
    return { sample, request: requests[0], requests };
  });
}

export async function createCustomTestDefinition(data: {
  name: string;
  categoryId: string;
  materialTypeId?: string;
  description?: string;
  purpose?: string;
  scope: 'LABORATORY' | 'FIELD' | 'INSPECTION';
  method?: string;
  reference?: string;
  parameters: Array<{ code: string; name: string; inputType: string; unit?: string; required: boolean; description?: string }>;
  criteria: Array<{ parameterCode: string; name: string; operator?: string; minimum?: number; maximum?: number; expectedText?: string; unit?: string; sourceReference?: string }>;
  actorId: string;
}) {
  return transaction(async (tx) => {
    const category = await tx.getOne<{ code: string }>('SELECT code FROM material_categories WHERE id = $1 AND is_active = TRUE', [data.categoryId]);
    if (!category) throw new Error('Material category not found.');
    if (data.materialTypeId) {
      const type = await tx.getOne<{ id: string }>('SELECT id FROM material_types WHERE id = $1 AND category_id = $2 AND is_active = TRUE', [data.materialTypeId, data.categoryId]);
      if (!type) throw new Error('Material type does not belong to the selected category.');
    }
    const parameters = data.parameters
      .map((parameter) => ({ ...parameter, code: parameter.code.trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_'), name: parameter.name.trim() }))
      .filter((parameter) => parameter.code && parameter.name);
    if (!parameters.length) throw new Error('Add at least one named test parameter.');
    if (new Set(parameters.map((parameter) => parameter.code)).size !== parameters.length) throw new Error('Parameter codes must be unique.');
    if (parameters.some((parameter) => !['NUMBER', 'TEXT', 'BOOLEAN', 'SELECT', 'DATE'].includes(parameter.inputType))) throw new Error('A parameter has an unsupported input type.');
    const parameterCodes = new Set(parameters.map((parameter) => parameter.code));
    const criteria = data.criteria.filter((criterion) => parameterCodes.has(criterion.parameterCode));
    if (criteria.length !== data.criteria.length) throw new Error('Each criterion must reference a saved parameter.');
    const codeRow = await tx.getOne<{ n: string }>("SELECT nextval('custom_test_number_seq')::text AS n");
    const code = `CUSTOM_${String(codeRow?.n || '0').padStart(6, '0')}`;
    const definition = await tx.getOne<TestDefinition>(`INSERT INTO test_definitions (
      code, name, description, material_family, verification_status, purpose, method_reference,
      source_notes, definition_kind, test_scope, created_by
    ) VALUES ($1,$2,$3,$4,'NEEDS_VERIFICATION',$5,$6,$7,'CUSTOM',$8,$9) RETURNING *`, [
      code, data.name, data.description || null, category.code, data.purpose || null,
      data.method || null, data.reference || 'Custom definition requires technical verification before official use.', data.scope, data.actorId,
    ]);
    if (!definition) throw new Error('Could not create custom definition.');
    const version = await tx.getOne<{ id: string }>(`INSERT INTO test_definition_versions (test_definition_id, version_no, status, parameter_schema, acceptance_schema, source_notes, created_by)
      VALUES ($1,1,'NEEDS_VERIFICATION',$2::jsonb,$3::jsonb,'Custom definition requires verification.',$4) RETURNING id`, [
      definition.id, JSON.stringify(parameters), JSON.stringify(criteria), data.actorId,
    ]);
    if (!version) throw new Error('Could not create custom definition version.');
    for (const [index, parameter] of parameters.entries()) {
      await tx.query(`INSERT INTO test_definition_parameters (
        definition_version_id, code, name, description, input_type, reference_unit, accepted_units, is_required, sort_order
      ) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9)`, [
        version.id, parameter.code, parameter.name, parameter.description || null, parameter.inputType,
        parameter.unit || null, JSON.stringify(parameter.unit ? [parameter.unit] : []), parameter.required, index,
      ]);
    }
    for (const [index, criterion] of criteria.entries()) {
      await tx.query(`INSERT INTO acceptance_rules (
        definition_version_id, code, name, verification_status, operator, rule_config, source_reference, sort_order
      ) VALUES ($1,$2,$3,'NEEDS_VERIFICATION',$4,$5::jsonb,$6,$7)`, [
        version.id, criterion.parameterCode, criterion.name, criterion.operator || null, JSON.stringify({
          unit: criterion.unit || null, minimum: criterion.minimum ?? null, maximum: criterion.maximum ?? null, expectedText: criterion.expectedText || null,
        }), criterion.sourceReference || null, index,
      ]);
    }
    await tx.query(`INSERT INTO test_definition_materials (test_definition_id, material_category_id, material_type_id) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`, [definition.id, data.categoryId, data.materialTypeId || null]);
    await tx.query(`INSERT INTO test_audit_log (entity_type, entity_id, action, after_state, actor_id) VALUES ('TEST_DEFINITION', $1, 'CUSTOM_CREATED', $2::jsonb, $3)`, [definition.id, JSON.stringify({ code, versionId: version.id }), data.actorId]);
    return { definition, versionId: version.id };
  });
}

export async function createCriteriaOverride(data: {
  requestId: string;
  parameterCode: string;
  criterion: Record<string, unknown>;
  reason: string;
  sourceReference: string;
  confirmProjectCriterion: boolean;
  actorId: string;
}) {
  return transaction(async (tx) => {
    if (!data.confirmProjectCriterion) throw new Error('Confirm that this is an applicable officer-defined project criterion.');
    if (!data.reason.trim() || !data.sourceReference.trim()) throw new Error('A reason and supporting project reference are required.');
    const request = await tx.getOne<{ definition_id: string; version_id: string; site_id: string; status: string }>(`SELECT d.id AS definition_id, r.definition_version_id AS version_id, r.site_id, r.status
      FROM test_requests r JOIN test_definition_versions v ON v.id = r.definition_version_id JOIN test_definitions d ON d.id = v.test_definition_id WHERE r.id = $1`, [data.requestId]);
    if (!request) throw new Error('Test request not found.');
    if (!['DRAFT', 'PENDING_TEST', 'PENDING_EVALUATION', 'REVIEW_REQUIRED', 'NOT_EVALUATED'].includes(request.status)) throw new Error('Criteria cannot be changed after the request is finalized.');
    const parameter = await tx.getOne<{ code: string }>('SELECT code FROM test_definition_parameters WHERE definition_version_id = $1 AND code = $2', [request.version_id, data.parameterCode]);
    if (!parameter) throw new Error('The selected parameter is not part of this test definition.');
    const version = await tx.getOne<{ next_version: number }>(`SELECT COALESCE(MAX(criterion_version), 0) + 1 AS next_version
      FROM test_criteria_overrides WHERE test_definition_id = $1 AND site_id = $2 AND parameter_code = $3`, [request.definition_id, request.site_id, data.parameterCode]);
    const override = await tx.getOne<{ id: string }>(`INSERT INTO test_criteria_overrides (
      test_definition_id, definition_version_id, site_id, parameter_code, criterion, reason, source_reference,
      status, evidence_status, source_type, criterion_version, created_by, confirmed_by, confirmed_at
    ) VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,'VERIFIED','VPR','PROJECT_SPECIFICATION',$8,$9,$9,NOW()) RETURNING id`, [
      request.definition_id, request.version_id, request.site_id, data.parameterCode,
      JSON.stringify({ ...data.criterion, evidenceStatus: 'VPR', sourceType: 'PROJECT_SPECIFICATION', verified: true }),
      data.reason, data.sourceReference, version?.next_version || 1, data.actorId,
    ]);
    if (!override) throw new Error('Could not save criteria override.');
    let snapshot = await tx.getOne<{ id: string; criteria: LabCriterion[] }>('SELECT id, criteria FROM test_criteria_snapshots WHERE test_request_id = $1 FOR UPDATE', [data.requestId]);
    if (!snapshot) {
      const defaults = await tx.getMany<LabCriterion>(`SELECT ar.code AS "parameterCode", ar.name, ar.operator,
          ar.rule_config->>'unit' AS unit, NULLIF(ar.rule_config->>'minimum', '')::numeric AS minimum,
          NULLIF(ar.rule_config->>'maximum', '')::numeric AS maximum, ar.rule_config->>'expectedText' AS "expectedText",
          (ar.verification_status IN ('VERIFIED', 'APPROVED')) AS verified, ar.source_reference AS "sourceReference",
          ar.verification_status AS status, ar.source_type AS "sourceType",
          ar.evidence_status AS "evidenceStatus", ar.rule_type AS "ruleType",
          ar.criterion_version AS "criterionVersion", ar.rule_config->>'criterionText' AS "criterionText"
        FROM acceptance_rules ar WHERE ar.definition_version_id = $1 AND ar.verification_status <> 'RETIRED'
        ORDER BY ar.sort_order, ar.name`, [request.version_id]);
      snapshot = await tx.getOne<{ id: string; criteria: LabCriterion[] }>(`INSERT INTO test_criteria_snapshots (test_request_id, definition_version_id, criteria, captured_by)
        VALUES ($1, $2, $3::jsonb, $4) RETURNING id, criteria`, [data.requestId, request.version_id, JSON.stringify(defaults), data.actorId]);
      if (snapshot) await tx.query('UPDATE test_requests SET criteria_snapshot_id = $2 WHERE id = $1', [data.requestId, snapshot.id]);
    }
    const nextCriteria = [...(snapshot?.criteria || [])].filter((criterion) => criterion.parameterCode !== data.parameterCode);
    nextCriteria.push({ parameterCode: data.parameterCode, name: data.parameterCode, ...data.criterion,
      verified: true, status: 'VERIFIED', evidenceStatus: 'VPR', sourceType: 'PROJECT_SPECIFICATION',
      sourceReference: data.sourceReference, criterionVersion: version?.next_version || 1 });
    if (snapshot) await tx.query('UPDATE test_criteria_snapshots SET criteria = $2::jsonb, captured_at = NOW() WHERE test_request_id = $1', [data.requestId, JSON.stringify(nextCriteria)]);
    await tx.query(`INSERT INTO test_criteria_override_audit (override_id, action, new_value, reason, actor_id) VALUES ($1,'CONFIRMED',$2::jsonb,$3,$4)`, [override.id, JSON.stringify(data.criterion), data.reason, data.actorId]);
    return override;
  });
}

export async function configureLabDefinition(data: {
  definitionId: string;
  methodReference?: string;
  standardNumber?: string;
  standardPart?: string;
  editionYear?: number;
  clause?: string;
  sourceUrl?: string;
  sourceNotes?: string;
  criteria: Array<{ parameterCode: string; name: string; operator?: string; minimum?: number; maximum?: number; expectedText?: string; unit?: string; sourceReference?: string }>;
  actorId: string;
}) {
  return transaction(async (tx) => {
    const definition = await tx.getOne<{ id: string; version_id: string }>(`SELECT d.id, v.id AS version_id
      FROM test_definitions d JOIN test_definition_versions v ON v.test_definition_id = d.id
      WHERE d.id = $1 AND v.version_no = (SELECT MAX(v2.version_no) FROM test_definition_versions v2 WHERE v2.test_definition_id = d.id)
      FOR UPDATE`, [data.definitionId]);
    if (!definition) throw new Error('Test definition not found.');
    const parameters = await tx.getMany<{ code: string; name: string; is_required: boolean }>('SELECT code, name, is_required FROM test_definition_parameters WHERE definition_version_id = $1', [definition.version_id]);
    const parameterMap = new Map(parameters.map((parameter) => [parameter.code, parameter]));
    const submitted = data.criteria.filter((criterion) => parameterMap.has(criterion.parameterCode));
    for (const criterion of submitted) {
      const hasRule = Boolean(criterion.operator && (criterion.minimum !== undefined || criterion.maximum !== undefined || criterion.expectedText));
      const verified = Boolean(hasRule && criterion.sourceReference);
      await tx.query(`INSERT INTO acceptance_rules (
        definition_version_id, code, name, verification_status, operator, rule_config, source_reference, sort_order
      ) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8)
      ON CONFLICT (definition_version_id, code) DO UPDATE SET
        name = EXCLUDED.name, verification_status = EXCLUDED.verification_status,
        operator = EXCLUDED.operator, rule_config = EXCLUDED.rule_config,
        source_reference = EXCLUDED.source_reference, sort_order = EXCLUDED.sort_order`, [
        definition.version_id, criterion.parameterCode, criterion.name || parameterMap.get(criterion.parameterCode)?.name || criterion.parameterCode,
        verified ? 'VERIFIED' : 'NEEDS_VERIFICATION', criterion.operator || null, JSON.stringify({ unit: criterion.unit || null, minimum: criterion.minimum ?? null, maximum: criterion.maximum ?? null, expectedText: criterion.expectedText || null }), criterion.sourceReference || null, parameters.findIndex((parameter) => parameter.code === criterion.parameterCode),
      ]);
    }
    const activeCriteria = await tx.getMany<{ parameter_code: string; verification_status: string; source_reference: string | null }>(`SELECT code AS parameter_code, verification_status, source_reference
      FROM acceptance_rules WHERE definition_version_id = $1 AND verification_status <> 'RETIRED'`, [definition.version_id]);
    const criteriaByCode = new Map(activeCriteria.map((criterion) => [criterion.parameter_code, criterion]));
    const allRequiredConfigured = parameters.filter((parameter) => parameter.is_required).every((parameter) => criteriaByCode.get(parameter.code)?.verification_status === 'VERIFIED' && Boolean(criteriaByCode.get(parameter.code)?.source_reference));
    const technicallyVerified = Boolean(data.methodReference && (data.standardNumber || data.sourceUrl) && allRequiredConfigured);
    await tx.query(`UPDATE test_definitions SET method_reference = $2, standard_number = $3, standard_part = $4,
      edition_year = $5, clause = $6, source_url = $7, source_notes = $8,
      verification_status = $9, verified_by = CASE WHEN $9 = 'VERIFIED' THEN $10 ELSE verified_by END,
      last_verified_at = CASE WHEN $9 = 'VERIFIED' THEN NOW() ELSE last_verified_at END, updated_at = NOW()
      WHERE id = $1`, [data.definitionId, data.methodReference || null, data.standardNumber || null, data.standardPart || null, data.editionYear ?? null, data.clause || null, data.sourceUrl || null, data.sourceNotes || null, technicallyVerified ? 'VERIFIED' : 'NEEDS_VERIFICATION', data.actorId]);
    await tx.query('UPDATE test_definition_versions SET status = $2, source_notes = $3 WHERE id = $1', [definition.version_id, technicallyVerified ? 'VERIFIED' : 'NEEDS_VERIFICATION', data.sourceNotes || null]);
    await tx.query(`INSERT INTO test_audit_log (entity_type, entity_id, action, after_state, actor_id)
      VALUES ('TEST_DEFINITION', $1, 'TECHNICAL_CONFIGURATION_SAVED', $2::jsonb, $3)`, [data.definitionId, JSON.stringify({ versionId: definition.version_id, verificationStatus: technicallyVerified ? 'VERIFIED' : 'NEEDS_VERIFICATION', criterionCount: submitted.length }), data.actorId]);
    return { verificationStatus: technicallyVerified ? 'VERIFIED' : 'NEEDS_VERIFICATION' };
  });
}

export async function saveLabResult(data: {
  requestId: string;
  readings: Array<{ parameterCode: string; rawValue?: string; rawUnit?: string; valueText?: string; valueBoolean?: boolean }>;
  correctionReason?: string;
  actorId: string;
}) {
  return transaction(async (tx) => {
    const request = await tx.getOne<{ id: string; status: string; definition_version_id: string; formula_key: string | null; formula_version: string | null; verification_status: string }>(`SELECT r.id, r.status, r.definition_version_id, d.formula_key, d.formula_version, d.verification_status
      FROM test_requests r JOIN test_definition_versions v ON v.id = r.definition_version_id JOIN test_definitions d ON d.id = v.test_definition_id
      WHERE r.id = $1 FOR UPDATE`, [data.requestId]);
    if (!request) throw new Error('Test request not found.');
    const existingObservation = await tx.getOne<{ count: number }>('SELECT COUNT(*)::int AS count FROM test_observations WHERE test_request_id = $1', [data.requestId]);
    if ((existingObservation?.count || 0) > 0 && !data.correctionReason?.trim()) {
      throw new Error('A correction reason is required when changing or recalculating an existing result.');
    }
    const parameters = await tx.getMany<LabParameter>('SELECT * FROM test_definition_parameters WHERE definition_version_id = $1 ORDER BY sort_order', [request.definition_version_id]);
    const parameterMap = new Map(parameters.map((parameter) => [parameter.code, parameter]));
    const snapshot = await tx.getOne<{ criteria: LabCriterion[] }>('SELECT criteria FROM test_criteria_snapshots WHERE test_request_id = $1', [data.requestId]);
    const criteria = snapshot?.criteria || [];
    const values: Record<string, number | string | boolean> = {};
    const numericReadings: Record<string, number[]> = {};
    for (const reading of data.readings) {
      if (!reading.parameterCode) continue;
      const parameter = parameterMap.get(reading.parameterCode);
      if (!parameter) throw new Error(`Unknown parameter: ${reading.parameterCode}`);
      const raw = reading.rawValue?.trim();
      const hasValue = Boolean(raw || reading.valueText?.trim() || reading.valueBoolean !== undefined);
      if (!hasValue) continue;
      let normalizedValue: number | null = null;
      let normalizedUnit: string | null = null;
      if (parameter.input_type === 'NUMBER') {
        const numeric = Number(raw);
        if (!Number.isFinite(numeric)) throw new Error(`${parameter.name} must be numeric.`);
        normalizedValue = numeric;
        normalizedUnit = reading.rawUnit || parameter.reference_unit || null;
        if (reading.rawUnit && parameter.reference_unit && reading.rawUnit !== parameter.reference_unit) {
          if (!isSupportedUnit(reading.rawUnit) || !isSupportedUnit(parameter.reference_unit)) throw new Error(`Unit conversion is not configured for ${parameter.name}.`);
          normalizedValue = convertUnit(numeric, reading.rawUnit, parameter.reference_unit);
          normalizedUnit = parameter.reference_unit;
        }
        values[reading.parameterCode] = normalizedValue;
        numericReadings[reading.parameterCode] = [...(numericReadings[reading.parameterCode] || []), normalizedValue];
      } else if (parameter.input_type === 'BOOLEAN') {
        values[reading.parameterCode] = reading.valueBoolean ?? reading.valueText === 'true';
      } else {
        values[reading.parameterCode] = reading.valueText || raw || '';
      }
      const previous = await tx.getOne<{ revision_no: number }>('SELECT revision_no FROM test_observations WHERE test_request_id = $1 AND parameter_code = $2 ORDER BY revision_no DESC LIMIT 1', [data.requestId, reading.parameterCode]);
      await tx.query(`INSERT INTO test_observations (
        test_request_id, parameter_id, parameter_code, raw_value, raw_unit, normalized_value, normalized_unit,
        value_text, value_boolean, value_source, unit_dimension, entered_by, revision_no
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'MEASURED',$10,$11,$12)`, [
        data.requestId, parameter.id, reading.parameterCode, raw || null, reading.rawUnit || null, normalizedValue,
        normalizedUnit, reading.valueText || null, reading.valueBoolean ?? null, parameter.dimension || null,
        data.actorId, (previous?.revision_no || 0) + 1,
      ]);
    }

    let calculation: ReturnType<typeof calculate> | null = null;
    if (request.formula_key && request.formula_version === '1') {
      try {
        const numericInputs: Record<string, number | number[]> = {};
        for (const [key, value] of Object.entries(values)) if (typeof value === 'number') {
          numericInputs[key] = value;
          const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
          numericInputs[camelKey] = value;
        }
        if (request.formula_key === 'GRADING_PERCENTAGES') {
          numericInputs.retainedMasses = numericReadings.retained_mass || [];
          if (numericReadings.total_mass?.length) numericInputs.totalMass = numericReadings.total_mass[numericReadings.total_mass.length - 1];
        }
        calculation = calculate(request.formula_key as CalculationKey, numericInputs);
        if ('formulaKey' in calculation) {
          await tx.query(`INSERT INTO test_calculations (test_request_id, formula_key, formula_version, inputs, outputs, calculation_breakdown, calculated_by)
            VALUES ($1,$2,$3,$4::jsonb,$5::jsonb,$6,$7)`, [
            data.requestId, calculation.formulaKey, calculation.formulaVersion, JSON.stringify(calculation.inputs), JSON.stringify({ value: calculation.value, unit: calculation.unit }), calculation.breakdown, data.actorId,
          ]);
          values.result = calculation.value;
        } else {
          await tx.query(`INSERT INTO test_calculations (test_request_id, formula_key, formula_version, inputs, outputs, calculation_breakdown, calculated_by)
            VALUES ($1,$2,$3,$4::jsonb,$5::jsonb,$6,$7)`, [
            data.requestId, request.formula_key, request.formula_version, JSON.stringify(numericInputs), JSON.stringify(calculation), 'Retained percentage = retained mass ÷ total mass × 100; cumulative retained and passing percentages are calculated in sieve order.', data.actorId,
          ]);
        }
      } catch {
        calculation = null;
      }
    }

    const missingRequired = parameters.some((parameter) => parameter.is_required && values[parameter.code] === undefined);
    const hasApplicableRule = (criterion: LabCriterion) => Boolean(
      criterion.operator && (
        criterion.minimum !== null && criterion.minimum !== undefined ||
        criterion.maximum !== null && criterion.maximum !== undefined ||
        criterion.expectedText !== null && criterion.expectedText !== undefined && criterion.expectedText !== ''
      )
    );
    const hasUnverifiedCriterion = criteria.some((criterion) => !criterion.verified || (criterion.evidenceStatus && !['VSR', 'VPR'].includes(criterion.evidenceStatus)));
    const missingCriterion = parameters.some((parameter) => parameter.is_required && !criteria.some((criterion) => criterion.parameterCode === parameter.code && hasApplicableRule(criterion)));
    let status: 'PASS' | 'FAIL' | 'REVIEW_REQUIRED' | 'NOT_EVALUATED' = 'NOT_EVALUATED';
    const results: Array<Record<string, unknown>> = [];
    if (!Object.keys(values).length || missingRequired) {
      status = 'NOT_EVALUATED';
      results.push({ status, reason: 'Required measurements are missing. Enter the remaining readings to evaluate this test.' });
    } else if (!criteria.length) {
      status = 'NOT_EVALUATED';
      results.push({ status, reason: 'No applicable verified or officer-defined project criterion was captured for this request.' });
    } else if (hasUnverifiedCriterion || missingCriterion || criteria.some((criterion) => !hasApplicableRule(criterion))) {
      status = 'NOT_EVALUATED';
      results.push({ status, reason: 'Measurements were saved, but the catalogue criterion is unverified or has no applicable evaluation rule. Define and confirm a project criterion before making a PASS/FAIL decision.' });
    } else {
      for (const criterion of criteria) {
        const measuredValue = values[criterion.parameterCode] ?? values.result;
        const result = evaluateAcceptance(measuredValue as number | string | undefined, {
          verified: criterion.verified,
          operator: (criterion.operator || 'TEXT_EQUALS') as 'MIN' | 'MAX' | 'BETWEEN' | 'RANGE' | 'TOLERANCE' | 'EQUALS' | 'TEXT_EQUALS',
          minimum: criterion.minimum ?? undefined,
          maximum: criterion.maximum ?? undefined,
          expectedText: criterion.expectedText ?? undefined,
          sourceReference: criterion.sourceReference ?? undefined,
        });
        results.push({ parameterCode: criterion.parameterCode, measured: measuredValue, criterion, ...result });
      }
      status = results.some((result) => result.status === 'FAIL') ? 'FAIL' : results.every((result) => result.status === 'PASS') ? 'PASS' : 'REVIEW_REQUIRED';
    }
    const confidenceReasons: string[] = [];
    if (missingRequired || !Object.keys(values).length) confidenceReasons.push('Required observations are missing.');
    if (!criteria.length || missingCriterion || hasUnverifiedCriterion || criteria.some((criterion) => !hasApplicableRule(criterion))) confidenceReasons.push('The acceptance criterion is missing, ambiguous, or not verified against the handbook.');
    if (request.formula_key && !calculation) confidenceReasons.push('The selected handbook calculation could not be completed from the supplied inputs.');
    if (status === 'FAIL') confidenceReasons.push('The calculated/observed value is outside the captured acceptance limit.');
    if (data.correctionReason?.trim()) confidenceReasons.push(`Officer correction: ${data.correctionReason.trim()}`);
    const confidenceLevel = confidenceReasons.length === 0 ? 'HIGH' : 'LOW';
    await tx.query(`INSERT INTO test_evaluations (
        test_request_id, criteria_snapshot_id, status, rule_version, results, remarks,
        confidence_level, confidence_reason, correction_reason, evaluated_by
      ) VALUES ($1,$2,$3,'1',$4::jsonb,$5,$6,$7,$8,$9)`, [
      data.requestId,
      snapshot ? (await tx.getOne<{ id: string }>('SELECT id FROM test_criteria_snapshots WHERE test_request_id = $1', [data.requestId]))?.id || null : null,
      status, JSON.stringify(results), calculation && 'formulaKey' in calculation ? calculation.breakdown : null,
      confidenceLevel, confidenceReasons.join(' '), data.correctionReason?.trim() || null, data.actorId,
    ]);
    await tx.query(`UPDATE test_requests SET status = $2::varchar,
      completed_at = CASE WHEN $2::varchar IN ('PASS', 'FAIL', 'REVIEW_REQUIRED', 'NOT_EVALUATED') THEN NOW() ELSE completed_at END,
      updated_at = NOW() WHERE id = $1`, [data.requestId, status]);
    await tx.query(`INSERT INTO test_audit_log (entity_type, entity_id, action, after_state, actor_id)
      VALUES ('TEST_REQUEST', $1, 'RESULT_SAVED', $2::jsonb, $3)`, [data.requestId, JSON.stringify({ status, resultCount: results.length }), data.actorId]);
    return { status, results, calculation, confidenceLevel, confidenceReason: confidenceReasons.join(' ') || 'All required inputs and verified criteria are present.' };
  });
}

export async function addLabObservation(data: {
  requestId: string;
  parameterCode: string;
  rawValue?: string;
  rawUnit?: string;
  valueText?: string;
  valueBoolean?: boolean;
  actorId: string;
}) {
  return transaction(async (tx) => {
    const request = await tx.getOne<{ id: string; site_id: string }>('SELECT id, site_id FROM test_requests WHERE id = $1', [data.requestId]);
    if (!request) throw new Error('Test request not found.');
    const previous = await tx.getOne<{ revision_no: number }>('SELECT revision_no FROM test_observations WHERE test_request_id = $1 AND parameter_code = $2 ORDER BY revision_no DESC LIMIT 1', [data.requestId, data.parameterCode]);
    const observation = await tx.getOne(`INSERT INTO test_observations (test_request_id, parameter_code, raw_value, raw_unit, value_text, value_boolean, entered_by, revision_no)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`, [data.requestId, data.parameterCode, data.rawValue || null, data.rawUnit || null, data.valueText || null, data.valueBoolean ?? null, data.actorId, (previous?.revision_no || 0) + 1]);
    await tx.query(`UPDATE test_requests SET status = 'PENDING_EVALUATION', updated_at = NOW() WHERE id = $1 AND status = 'PENDING_TEST'`, [data.requestId]);
    return observation;
  });
}
