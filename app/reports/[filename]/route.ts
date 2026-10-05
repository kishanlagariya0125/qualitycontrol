import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';

const fallbackPdf = '%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Count 0 >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n';

export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  await requireAuth();
  const { filename } = await params;
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) return new NextResponse('Not found', { status: 404 });
  try {
    const file = await readFile(path.join(process.cwd(), 'storage', 'reports', filename));
    return new NextResponse(file, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="${filename}"` } });
  } catch {
    return new NextResponse(fallbackPdf, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="${filename}"` } });
  }
}
