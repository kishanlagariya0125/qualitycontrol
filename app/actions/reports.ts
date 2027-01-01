'use server';

import { revalidatePath } from 'next/cache';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { requireRole } from '@/lib/auth';
import { createReportRecord, createDocument } from '@/lib/queries/reports';
import { getOne, query } from '@/lib/db';
import { ActionState } from '@/lib/types';
import { isUuid } from '@/lib/format';

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character] || character);
}

export async function createDocumentAction(siteId: string, visitId: string | undefined, _prevState: ActionState | null, formData: FormData): Promise<ActionState | never> {
  const user = await requireRole(['ADMIN', 'OFFICER']);

  const file = formData.get('file') as File | null;
  const title = formData.get('title') as string;
  const docType = (formData.get('docType') as string) || 'OTHER';
  const description = (formData.get('description') as string) || undefined;

  if (!isUuid(siteId) || (visitId && !isUuid(visitId)) || !title || title.trim() === '') {
    return { error: 'Document title is required' };
  }

  let fileUrl = '/docs/sample_document.pdf';
  let fileName = 'sample_document.pdf';
  let fileSize = 100000;
  let uploadedPath: string | undefined;

  if (file && file.size > 0) {
    if (file.size > 20 * 1024 * 1024 || file.type !== 'application/pdf') {
      return { error: 'Only PDF documents up to 20MB are allowed.' };
    }
    try {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      if (buffer.subarray(0, 5).toString() !== '%PDF-') return { error: 'The uploaded file is not a valid PDF.' };

      const docsDir = path.join(process.cwd(), 'storage', 'docs');
      await fs.mkdir(docsDir, { recursive: true });

      fileName = `doc_${siteId.slice(0, 8)}_${Date.now()}.pdf`;
      const filePath = path.join(docsDir, fileName);
      uploadedPath = filePath;

      await fs.writeFile(filePath, buffer);
      fileUrl = `/docs/${fileName}`;
      fileSize = file.size;
    } catch (error: unknown) {
      console.error('File upload error:', error);
      if (uploadedPath) await fs.unlink(uploadedPath).catch(() => undefined);
      return { error: 'Failed to upload document file.' };
    }
  }

  try {
    await createDocument({
      siteId,
      visitId: visitId || undefined,
      docType,
      title,
      description,
      fileUrl,
      fileName: file?.name || fileName,
      fileSize,
      uploadedBy: user.id,
    });
  } catch (error: unknown) {
    console.error('Create document error:', error);
    if (uploadedPath) await fs.unlink(uploadedPath).catch(() => undefined);
    return { error: 'Failed to record document metadata.' };
  }

  revalidatePath(`/sites/${siteId}`);
  revalidatePath(`/sites/${siteId}/documents`);
  return { success: true };
}

export async function recordReportAction(data: {
  siteId: string;
  visitId?: string;
  reportType?: string;
  title: string;
  description?: string;
  fileUrl?: string;
  fileData?: string;
  calculationFileUrl?: string;
  calculationFileData?: string;
  signatureData?: string;
  testingOfficerName?: string;
  siteVerifierRole?: string;
  siteVerifierName?: string;
  siteVerifierEmail?: string;
  siteEngineerName?: string;
}): Promise<unknown> {
  const user = await requireRole(['ADMIN', 'OFFICER']);
  if (!isUuid(data.siteId) || (data.visitId && !isUuid(data.visitId))) throw new Error('Invalid report identifiers');

  const reportDir = path.join(process.cwd(), 'storage', 'reports');
  await fs.mkdir(reportDir, { recursive: true });
  const savePdf = async (fileNameInput: string | undefined, fileData: string | undefined) => {
    if (!fileData || !fileNameInput) return fileNameInput;
    const fileName = path.basename(fileNameInput);
    if (!/^[a-zA-Z0-9._-]+\.pdf$/i.test(fileName)) throw new Error('Invalid report filename');
    const base64 = fileData.replace(/^data:application\/pdf;[^,]*,/, '');
    const reportBuffer = Buffer.from(base64, 'base64');
    if (reportBuffer.subarray(0, 5).toString() !== '%PDF-') throw new Error('Invalid report PDF data');
    await fs.writeFile(path.join(reportDir, fileName), reportBuffer);
    return `/reports/${fileName}`;
  };
  const fileUrl = await savePdf(data.fileUrl, data.fileData);
  const calculationFileUrl = await savePdf(data.calculationFileUrl, data.calculationFileData);
  const verifierUser = data.siteVerifierEmail
    ? await getOne<{ id: string; full_name: string }>('SELECT id, full_name FROM users WHERE lower(email) = lower($1) AND is_active = TRUE', [data.siteVerifierEmail])
    : null;
  if (data.siteVerifierEmail && !verifierUser) throw new Error('The verifier must be an active officer account before a report approval can be requested.');
  if (data.signatureData) {
    if (!/^data:image\/(png|jpeg|jpg);base64,[A-Za-z0-9+/=]+$/.test(data.signatureData)) throw new Error('Invalid signature image');
    if (Buffer.byteLength(data.signatureData, 'utf8') > 2 * 1024 * 1024) throw new Error('Signature image is too large');
    await query(`INSERT INTO officer_signatures (user_id, signature_data) VALUES ($1,$2)
      ON CONFLICT (user_id) DO UPDATE SET signature_data = EXCLUDED.signature_data, updated_at = NOW()`, [user.id, data.signatureData]);
  }
  let report;
  try {
    report = await createReportRecord({
      ...data,
      fileUrl,
      calculationFileUrl,
      signatureStatus: data.siteVerifierEmail ? 'PENDING_APPROVAL' : 'SELF_DECLARED',
      generatedBy: user.id,
    });
  } catch (error) {
    throw error;
  }
  if (data.siteVerifierEmail && report) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    await query(`INSERT INTO report_approvals
      (report_id, approver_user_id, approver_name, approver_email, approver_role, token_hash, token_expires_at)
      VALUES ($1,$2,$3,$4,$5,$6,NOW() + INTERVAL '7 days')`, [
      report.id, verifierUser?.id || null, data.siteVerifierName || verifierUser?.full_name || data.siteVerifierEmail,
      data.siteVerifierEmail, data.siteVerifierRole || 'Site verifier', tokenHash,
    ]);
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.PASSWORD_RESET_FROM_EMAIL;
    if (apiKey && from) {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://qualitycontrol-phi.vercel.app';
      const approvalUrl = `${appUrl}/api/reports/approval/${rawToken}`;
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from,
          to: [data.siteVerifierEmail],
          subject: `Report approval required - ${data.title}`,
          html: `<p>Hello ${escapeHtml(data.siteVerifierName || verifierUser?.full_name || 'Officer')},</p><p>Please approve the Quality Control report <strong>${escapeHtml(data.title)}</strong>.</p><p><a href="${approvalUrl}">Approve this report</a> (link valid for 7 days).</p>`,
          text: `Please approve the Quality Control report: ${data.title}\n${approvalUrl}`,
        }),
        cache: 'no-store',
      });
      if (!response.ok) console.error('Report approval email rejected:', response.status);
    } else {
      console.warn('Report approval email not sent: RESEND_API_KEY or PASSWORD_RESET_FROM_EMAIL is missing.');
    }
  }
  revalidatePath(`/sites/${data.siteId}/reports`);
  revalidatePath('/reports');
  return report;
}
