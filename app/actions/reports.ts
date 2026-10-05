'use server';

import { revalidatePath } from 'next/cache';
import fs from 'fs/promises';
import path from 'path';
import { requireRole } from '@/lib/auth';
import { createReportRecord, createDocument } from '@/lib/queries/reports';
import { ActionState } from '@/lib/types';
import { isUuid } from '@/lib/format';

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
}): Promise<unknown> {
  const user = await requireRole(['ADMIN', 'OFFICER']);
  if (!isUuid(data.siteId) || (data.visitId && !isUuid(data.visitId))) throw new Error('Invalid report identifiers');

  let fileUrl = data.fileUrl;
  let reportPath: string | undefined;
  if (data.fileData && data.fileUrl) {
    const fileName = path.basename(data.fileUrl);
    if (!/^[a-zA-Z0-9._-]+\.pdf$/i.test(fileName)) throw new Error('Invalid report filename');
    const reportDir = path.join(process.cwd(), 'storage', 'reports');
    await fs.mkdir(reportDir, { recursive: true });
    const base64 = data.fileData.replace(/^data:application\/pdf;[^,]*,/, '');
    const reportBuffer = Buffer.from(base64, 'base64');
    if (reportBuffer.subarray(0, 5).toString() !== '%PDF-') throw new Error('Invalid report PDF data');
    reportPath = path.join(reportDir, fileName);
    await fs.writeFile(reportPath, reportBuffer);
    fileUrl = `/reports/${fileName}`;
  }
  let report;
  try {
    report = await createReportRecord({
      ...data,
      fileUrl,
      generatedBy: user.id,
    });
  } catch (error) {
    if (reportPath) await fs.unlink(reportPath).catch(() => undefined);
    throw error;
  }
  revalidatePath(`/sites/${data.siteId}/reports`);
  revalidatePath('/reports');
  return report;
}
