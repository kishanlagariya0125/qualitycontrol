import { getOne, getMany } from '@/lib/db';
import { Measurement } from '@/lib/types';

export async function getMeasurementsBySiteId(siteId: string) {
  const sql = `
    SELECT 
      m.*,
      v.visit_number,
      v.visit_date
    FROM measurements m
    LEFT JOIN site_visits v ON m.visit_id = v.id
    WHERE m.site_id = $1
    ORDER BY m.created_at DESC
  `;
  return getMany<Measurement>(sql, [siteId]);
}

export async function createMeasurement(data: {
  siteId: string;
  visitId?: string;
  parameter: string;
  locationOrChainage?: string;
  referenceValue?: number | null;
  observedValue?: number | null;
  unit: string;
  remarks?: string;
}) {
  if (data.visitId) {
    const visit = await getOne<{ id: string }>('SELECT id FROM site_visits WHERE id = $1 AND site_id = $2', [data.visitId, data.siteId]);
    if (!visit) throw new Error('Visit does not belong to site');
  }
  const sql = `
    INSERT INTO measurements (
      site_id, visit_id, parameter, location_or_chainage,
      reference_value, observed_value, unit, remarks
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *
  `;
  return getOne<Measurement>(sql, [
    data.siteId,
    data.visitId || null,
    data.parameter,
    data.locationOrChainage || null,
    data.referenceValue ?? null,
    data.observedValue ?? null,
    data.unit,
    data.remarks || null,
  ]);
}

export async function compareMeasurementsAcrossVisits(siteId: string, parameter?: string) {
  let sql = `
    SELECT 
      m.parameter,
      m.location_or_chainage,
      m.reference_value,
      m.observed_value,
      m.unit,
      m.remarks,
      v.visit_number,
      v.visit_date
    FROM measurements m
    JOIN site_visits v ON m.visit_id = v.id
    WHERE m.site_id = $1
  `;
  const params: unknown[] = [siteId];

  if (parameter) {
    sql += ` AND m.parameter ILIKE $2`;
    params.push(`%${parameter}%`);
  }

  sql += ` ORDER BY m.parameter, v.visit_number ASC`;
  return getMany<{
    parameter: string;
    location_or_chainage: string | null;
    reference_value: number | null;
    observed_value: number | null;
    unit: string;
    remarks: string | null;
    visit_number: number;
    visit_date: string;
  }>(sql, params);
}
