import { getOne, getMany, transaction } from '@/lib/db';
import { SiteVisit, InspectionChecklist, InspectionObservation, VisitStatus } from '@/lib/types';

export async function getVisitsBySiteId(siteId: string) {
  const sql = `
    SELECT 
      v.*,
      u.full_name as officer_name
    FROM site_visits v
    LEFT JOIN users u ON v.officer_id = u.id
    WHERE v.site_id = $1
    ORDER BY v.visit_number DESC
  `;
  return getMany<SiteVisit>(sql, [siteId]);
}

export async function getVisitById(visitId: string, siteId?: string) {
  const sql = `
    SELECT 
      v.*,
      u.full_name as officer_name,
      s.site_name,
      s.site_code,
      s.structure_type,
      s.village,
      s.taluka,
      s.district,
      s.state,
      s.pincode,
      s.address,
      s.latitude::float8 AS latitude,
      s.longitude::float8 AS longitude
    FROM site_visits v
    JOIN sites s ON v.site_id = s.id
    LEFT JOIN users u ON v.officer_id = u.id
    WHERE v.id = $1
      AND ($2::uuid IS NULL OR v.site_id = $2::uuid)
  `;
  return getOne<SiteVisit & { site_name: string; site_code: string; structure_type: string; village: string | null; taluka: string | null; district: string | null; state: string | null; pincode: string | null; address: string | null; latitude: number | null; longitude: number | null }>(sql, [visitId, siteId || null]);
}

export async function getNextVisitNumber(siteId: string): Promise<number> {
  const res = await getOne<{ max_num: number | null }>(
    'SELECT MAX(visit_number) as max_num FROM site_visits WHERE site_id = $1',
    [siteId]
  );
  return (res?.max_num || 0) + 1;
}

export async function createVisit(data: {
  siteId: string;
  visitDate: string;
  visitTime?: string;
  officerId: string;
  purpose?: string;
  workStage?: string;
  generalObservation?: string;
  qualityObservation?: string;
  recommendations?: string;
  nextInspectionDate?: string;
  status?: VisitStatus;
}) {
  return transaction(async (tx) => {
    // 1. Get next visit number automatically for this site
    const numRes = await tx.getOne<{ max_num: number | null }>(
      'SELECT MAX(visit_number) as max_num FROM site_visits WHERE site_id = $1',
      [data.siteId]
    );
    const visitNumber = (numRes?.max_num || 0) + 1;

    // 2. Insert site visit
    const visitSql = `
      INSERT INTO site_visits (
        site_id, visit_number, visit_date, visit_time, officer_id,
        purpose, work_stage, general_observation, quality_observation,
        recommendations, next_inspection_date, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
    `;
    const visit = await tx.getOne<SiteVisit>(visitSql, [
      data.siteId,
      visitNumber,
      data.visitDate,
      data.visitTime || null,
      data.officerId,
      data.purpose || null,
      data.workStage || null,
      data.generalObservation || null,
      data.qualityObservation || null,
      data.recommendations || null,
      data.nextInspectionDate || null,
      data.status || 'DRAFT',
    ]);

    if (!visit) throw new Error('Failed to create visit');

    // 3. Update site inspection dates
    await tx.query(`
      UPDATE sites 
      SET 
        first_inspection_date = COALESCE(first_inspection_date, $1::date),
        last_inspection_date = $1::date,
        updated_at = NOW()
      WHERE id = $2
    `, [data.visitDate, data.siteId]);

    // 4. Fetch structure type checklist templates and pre-populate inspection checklist
    const site = await tx.getOne<{ structure_type: string }>('SELECT structure_type FROM sites WHERE id = $1', [data.siteId]);
    if (site) {
      const templates = await tx.getMany<{ id: string; item_name: string }>(
        'SELECT id, item_name FROM checklist_templates WHERE structure_type = $1 AND is_active = true ORDER BY sort_order ASC',
        [site.structure_type]
      );

      for (const t of templates) {
        await tx.query(`
          INSERT INTO inspection_checklists (
            visit_id, site_id, template_item_id, item_name, result
          ) VALUES ($1, $2, $3, $4, NULL)
        `, [visit.id, data.siteId, t.id, t.item_name]);
      }
    }

    return visit;
  });
}

export async function updateVisit(visitId: string, data: Partial<SiteVisit>) {
  const fields: string[] = [];
  const params: unknown[] = [];
  let paramIdx = 1;

  if (data.visit_date !== undefined) {
    fields.push(`visit_date = $${paramIdx++}`);
    params.push(data.visit_date);
  }
  if (data.visit_time !== undefined) {
    fields.push(`visit_time = $${paramIdx++}`);
    params.push(data.visit_time);
  }
  if (data.purpose !== undefined) {
    fields.push(`purpose = $${paramIdx++}`);
    params.push(data.purpose);
  }
  if (data.work_stage !== undefined) {
    fields.push(`work_stage = $${paramIdx++}`);
    params.push(data.work_stage);
  }
  if (data.general_observation !== undefined) {
    fields.push(`general_observation = $${paramIdx++}`);
    params.push(data.general_observation);
  }
  if (data.quality_observation !== undefined) {
    fields.push(`quality_observation = $${paramIdx++}`);
    params.push(data.quality_observation);
  }
  if (data.recommendations !== undefined) {
    fields.push(`recommendations = $${paramIdx++}`);
    params.push(data.recommendations);
  }
  if (data.next_inspection_date !== undefined) {
    fields.push(`next_inspection_date = $${paramIdx++}`);
    params.push(data.next_inspection_date);
  }
  if (data.status !== undefined) {
    fields.push(`status = $${paramIdx++}`);
    params.push(data.status);
  }

  if (fields.length === 0) return getVisitById(visitId);

  fields.push(`updated_at = NOW()`);
  params.push(visitId);

  const sql = `UPDATE site_visits SET ${fields.join(', ')} WHERE id = $${paramIdx} RETURNING *`;
  return getOne<SiteVisit>(sql, params);
}

export async function getVisitChecklist(visitId: string) {
  const sql = `
    SELECT * FROM inspection_checklists
    WHERE visit_id = $1
    ORDER BY created_at ASC
  `;
  return getMany<InspectionChecklist>(sql, [visitId]);
}

export async function updateChecklistItem(
  id: string,
  siteId: string,
  visitId: string,
  data: Partial<InspectionChecklist>,
) {
  const fields: string[] = [];
  const params: unknown[] = [];
  let paramIdx = 1;

  if (data.result !== undefined) {
    fields.push(`result = $${paramIdx++}`);
    params.push(data.result);
  }
  if (data.remarks !== undefined) {
    fields.push(`remarks = $${paramIdx++}`);
    params.push(data.remarks);
  }
  if (data.reference_value !== undefined) {
    fields.push(`reference_value = $${paramIdx++}`);
    params.push(data.reference_value);
  }
  if (data.observed_value !== undefined) {
    fields.push(`observed_value = $${paramIdx++}`);
    params.push(data.observed_value);
  }

  if (fields.length === 0) return null;

  fields.push(`updated_at = NOW()`);
  params.push(id, siteId, visitId);

  const sql = `UPDATE inspection_checklists SET ${fields.join(', ')} WHERE id = $${paramIdx} AND site_id = $${paramIdx + 1} AND visit_id = $${paramIdx + 2} RETURNING *`;
  return getOne<InspectionChecklist>(sql, params);
}

export async function getVisitObservations(visitId: string) {
  return getMany<InspectionObservation>(
    'SELECT * FROM inspection_observations WHERE visit_id = $1 ORDER BY created_at DESC',
    [visitId]
  );
}

export async function createObservation(data: {
  visitId: string;
  siteId: string;
  observationType: string;
  observation: string;
  locationOrChainage?: string;
  severity?: string;
}) {
  const visit = await getOne<{ id: string }>('SELECT id FROM site_visits WHERE id = $1 AND site_id = $2', [data.visitId, data.siteId]);
  if (!visit) throw new Error('Visit does not belong to site');
  const sql = `
    INSERT INTO inspection_observations (
      visit_id, site_id, observation_type, observation, location_or_chainage, severity
    ) VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *
  `;
  return getOne<InspectionObservation>(sql, [
    data.visitId,
    data.siteId,
    data.observationType || 'GENERAL',
    data.observation,
    data.locationOrChainage || null,
    data.severity || null,
  ]);
}
