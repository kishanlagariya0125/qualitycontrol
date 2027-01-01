import { getOne, getMany } from '@/lib/db';
import { Report, Document } from '@/lib/types';

export async function getReportsBySiteId(siteId: string) {
  const sql = `
    SELECT 
      r.*,
      u.full_name as generator_name,
      v.visit_number
    FROM reports r
    LEFT JOIN users u ON r.generated_by = u.id
    LEFT JOIN site_visits v ON r.visit_id = v.id
    WHERE r.site_id = $1
    ORDER BY r.created_at DESC
  `;
  return getMany<Report>(sql, [siteId]);
}

export async function getAllReports() {
  const sql = `
    SELECT 
      r.*,
      s.site_name,
      s.site_code,
      s.structure_type,
      u.full_name as generator_name,
      v.visit_number
    FROM reports r
    JOIN sites s ON r.site_id = s.id
    LEFT JOIN users u ON r.generated_by = u.id
    LEFT JOIN site_visits v ON r.visit_id = v.id
    ORDER BY r.created_at DESC
  `;
  return getMany<Report & { site_name: string; site_code: string; structure_type: string }>(sql);
}

export async function createReportRecord(data: {
  siteId: string;
  visitId?: string;
  reportType?: string;
  title: string;
  description?: string;
  fileUrl?: string;
  calculationFileUrl?: string;
  signatureStatus?: string;
  testingOfficerName?: string;
  siteVerifierRole?: string;
  siteVerifierName?: string;
  siteVerifierEmail?: string;
  siteEngineerName?: string;
  generatedBy: string;
}) {
  if (data.visitId) {
    const visit = await getOne<{ id: string }>('SELECT id FROM site_visits WHERE id = $1 AND site_id = $2', [data.visitId, data.siteId]);
    if (!visit) throw new Error('Visit does not belong to site');
  }
  const sql = `
    INSERT INTO reports (
      site_id, visit_id, report_type, title, description, file_url, calculation_file_url,
      signature_status, testing_officer_name, site_verifier_role, site_verifier_name,
      site_verifier_email, site_engineer_name, generated_by
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
    RETURNING *
  `;
  return getOne<Report>(sql, [
    data.siteId,
    data.visitId || null,
    data.reportType || 'INSPECTION',
    data.title,
    data.description || null,
    data.fileUrl || null,
    data.calculationFileUrl || null,
    data.signatureStatus || 'PENDING_APPROVAL',
    data.testingOfficerName || null,
    data.siteVerifierRole || null,
    data.siteVerifierName || null,
    data.siteVerifierEmail || null,
    data.siteEngineerName || null,
    data.generatedBy,
  ]);
}

export async function getOfficerSignature(userId: string): Promise<string | null> {
  const row = await getOne<{ signature_data: string }>('SELECT signature_data FROM officer_signatures WHERE user_id = $1', [userId]);
  return row?.signature_data || null;
}

export async function getReportVerifierContacts() {
  return getMany<{ id: string; email: string; full_name: string; designation: string | null; role: string }>(
    `SELECT id, email, full_name, designation, role::text AS role
     FROM users WHERE is_active = TRUE AND role IN ('ADMIN', 'OFFICER')
     ORDER BY full_name`,
  );
}

export async function getDocumentsBySiteId(siteId: string) {
  const sql = `
    SELECT 
      d.*,
      u.full_name as uploader_name
    FROM documents d
    LEFT JOIN users u ON d.uploaded_by = u.id
    WHERE d.site_id = $1
    ORDER BY d.created_at DESC
  `;
  return getMany<Document & { uploader_name?: string }>(sql, [siteId]);
}

export async function createDocument(data: {
  siteId: string;
  visitId?: string;
  docType?: string;
  title: string;
  description?: string;
  fileUrl: string;
  fileName?: string;
  fileSize?: number;
  uploadedBy: string;
}) {
  if (data.visitId) {
    const visit = await getOne<{ id: string }>('SELECT id FROM site_visits WHERE id = $1 AND site_id = $2', [data.visitId, data.siteId]);
    if (!visit) throw new Error('Visit does not belong to site');
  }
  const sql = `
    INSERT INTO documents (
      site_id, visit_id, doc_type, title, description, file_url, file_name, file_size, uploaded_by
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *
  `;
  return getOne<Document>(sql, [
    data.siteId,
    data.visitId || null,
    data.docType || 'OTHER',
    data.title,
    data.description || null,
    data.fileUrl,
    data.fileName || null,
    data.fileSize || null,
    data.uploadedBy,
  ]);
}
