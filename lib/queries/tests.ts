import { getOne, getMany } from '@/lib/db';
import { QualityTest, TestType, TestResult } from '@/lib/types';

export async function getQualityTestsBySiteId(siteId: string) {
  const sql = `
    SELECT 
      t.*,
      v.visit_number,
      v.visit_date
    FROM quality_tests t
    LEFT JOIN site_visits v ON t.visit_id = v.id
    WHERE t.site_id = $1
    ORDER BY t.created_at DESC
  `;
  return getMany<QualityTest>(sql, [siteId]);
}

export async function createQualityTest(data: {
  siteId: string;
  visitId?: string;
  sampleId?: string;
  material: string;
  testType: TestType;
  sampleDate?: string;
  testDate?: string;
  referenceValue?: string;
  actualResult?: string;
  unit?: string;
  result?: TestResult;
  laboratory?: string;
  remarks?: string;
  reportFileUrl?: string;
}) {
  if (data.visitId) {
    const visit = await getOne<{ id: string }>('SELECT id FROM site_visits WHERE id = $1 AND site_id = $2', [data.visitId, data.siteId]);
    if (!visit) throw new Error('Visit does not belong to site');
  }
  const sql = `
    INSERT INTO quality_tests (
      site_id, visit_id, sample_id, material, test_type,
      sample_date, test_date, reference_value, actual_result,
      unit, result, laboratory, remarks, report_file_url
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
    RETURNING *
  `;
  return getOne<QualityTest>(sql, [
    data.siteId,
    data.visitId || null,
    data.sampleId || null,
    data.material,
    data.testType,
    data.sampleDate || null,
    data.testDate || null,
    data.referenceValue || null,
    data.actualResult || null,
    data.unit || null,
    data.result || 'PENDING',
    data.laboratory || null,
    data.remarks || null,
    data.reportFileUrl || null,
  ]);
}
