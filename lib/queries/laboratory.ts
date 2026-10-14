import { getMany, getOne, transaction } from '@/lib/db';
import { LabSample, LabTestRequest, MaterialCategory, MaterialType, Site, SiteVisit, TestDefinition } from '@/lib/types';

export interface LabCatalogue {
  categories: MaterialCategory[];
  materialTypes: MaterialType[];
  definitions: TestDefinition[];
}

export async function getLabCatalogue(): Promise<LabCatalogue> {
  const [categories, materialTypes, definitions] = await Promise.all([
    getMany<MaterialCategory>('SELECT * FROM material_categories WHERE is_active = TRUE ORDER BY sort_order, name'),
    getMany<MaterialType>(`SELECT mt.*, mc.name AS category_name
      FROM material_types mt JOIN material_categories mc ON mc.id = mt.category_id
      WHERE mt.is_active = TRUE ORDER BY mc.sort_order, mt.name`),
    getMany<TestDefinition>(`SELECT d.*, v.id AS version_id, v.version_no
      FROM test_definitions d
      JOIN test_definition_versions v ON v.test_definition_id = d.id
      WHERE d.is_active = TRUE AND v.status <> 'RETIRED'
      AND v.version_no = (SELECT MAX(v2.version_no) FROM test_definition_versions v2 WHERE v2.test_definition_id = d.id)
      ORDER BY d.material_family, d.name`),
  ]);
  return { categories, materialTypes, definitions };
}

export async function getLabRequests(siteId?: string, limit = 100): Promise<LabTestRequest[]> {
  return getMany<LabTestRequest>(`SELECT r.*, s.sample_code, s.material_description,
      d.name AS test_name, d.code AS test_code, d.verification_status,
      si.site_name, si.site_code, v.visit_number
    FROM test_requests r
    JOIN material_samples s ON s.id = r.sample_id
    JOIN test_definition_versions dv ON dv.id = r.definition_version_id
    JOIN test_definitions d ON d.id = dv.test_definition_id
    JOIN sites si ON si.id = r.site_id
    LEFT JOIN site_visits v ON v.id = r.visit_id
    WHERE ($1::uuid IS NULL OR r.site_id = $1::uuid)
    ORDER BY r.created_at DESC LIMIT $2`, [siteId || null, limit]);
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
      d.name AS test_name, d.code AS test_code, d.verification_status, d.description AS test_description,
      d.formula_key, d.formula_version, si.site_name, si.site_code, v.visit_number
    FROM test_requests r
    JOIN material_samples s ON s.id = r.sample_id
    JOIN test_definition_versions dv ON dv.id = r.definition_version_id
    JOIN test_definitions d ON d.id = dv.test_definition_id
    JOIN sites si ON si.id = r.site_id
    LEFT JOIN site_visits v ON v.id = r.visit_id
    WHERE r.id = $1`, [requestId]);
}

export async function getLabParameters(requestId: string) {
  return getMany(`SELECT p.* FROM test_definition_parameters p
    JOIN test_requests r ON r.definition_version_id = p.definition_version_id
    WHERE r.id = $1 ORDER BY p.sort_order, p.name`, [requestId]);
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
  dueDate?: string;
  remarks?: string;
  actorId: string;
}) {
  return transaction(async (tx) => {
    if (data.visitId) {
      const visit = await tx.getOne<{ id: string }>('SELECT id FROM site_visits WHERE id = $1 AND site_id = $2', [data.visitId, data.siteId]);
      if (!visit) throw new Error('The selected visit does not belong to the selected site.');
    }
    const definition = await tx.getOne<{ version_id: string }>(`SELECT v.id AS version_id
      FROM test_definitions d JOIN test_definition_versions v ON v.test_definition_id = d.id
      WHERE d.id = $1 AND d.is_active = TRUE AND v.status <> 'RETIRED'
      ORDER BY v.version_no DESC LIMIT 1`, [data.testDefinitionId]);
    if (!definition) throw new Error('The selected test definition is not available.');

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

    const requestCode = `QC-REQ-${new Date().getUTCFullYear()}-${await tx.getOne<{ n: string }>("SELECT nextval('lab_request_number_seq')::text AS n").then((row) => String(row?.n || '0').padStart(6, '0'))}`;
    const request = await tx.getOne<LabTestRequest>(`INSERT INTO test_requests (
      request_code, site_id, visit_id, sample_id, definition_version_id, status, requested_by, laboratory, due_date, remarks
    ) VALUES ($1,$2,$3,$4,$5,'PENDING_TEST',$6,$7,$8,$9) RETURNING *`, [
      requestCode, data.siteId, data.visitId || null, sample.id, definition.version_id, data.actorId,
      data.laboratory || null, data.dueDate || null, data.remarks || null,
    ]);
    if (!request) throw new Error('Could not create test request.');
    await tx.query(`INSERT INTO test_audit_log (entity_type, entity_id, action, after_state, actor_id)
      VALUES ('TEST_REQUEST', $1, 'CREATED', $2::jsonb, $3)`, [request.id, JSON.stringify({ sampleId: sample.id, status: request.status }), data.actorId]);
    return { sample, request };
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

export async function reviewLabRequest(data: { requestId: string; action: 'APPROVED' | 'RETURNED'; remarks?: string; actorId: string }) {
  return transaction(async (tx) => {
    const request = await tx.getOne<{ id: string; status: string }>('SELECT id, status FROM test_requests WHERE id = $1 FOR UPDATE', [data.requestId]);
    if (!request) throw new Error('Test request not found.');
    if (data.action === 'APPROVED' && !['PASS', 'FAIL', 'REVIEW_REQUIRED', 'RETEST_REQUIRED'].includes(request.status)) {
      throw new Error('A request must have a technical evaluation before approval review.');
    }
    const nextStatus = data.action === 'APPROVED' ? 'APPROVED' : 'REVIEW_REQUIRED';
    await tx.query('INSERT INTO test_reviews (test_request_id, action, remarks, reviewed_by) VALUES ($1,$2,$3,$4)', [data.requestId, data.action, data.remarks || null, data.actorId]);
    await tx.query('UPDATE test_requests SET status = $2, updated_at = NOW() WHERE id = $1', [data.requestId, nextStatus]);
    await tx.query(`INSERT INTO test_audit_log (entity_type, entity_id, action, after_state, actor_id) VALUES ('TEST_REQUEST', $1, $2, $3::jsonb, $4)`, [data.requestId, data.action, JSON.stringify({ status: nextStatus, remarks: data.remarks || null }), data.actorId]);
  });
}
