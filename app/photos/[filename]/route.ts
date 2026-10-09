import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { getPhotoByLegacyUrl } from '@/lib/queries/photos';

const fallbackSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="#eaf0fb"/><path d="M120 470l170-180 105 110 85-90 200 160H120z" fill="#5d87ff" opacity=".65"/><circle cx="570" cy="180" r="55" fill="#13deb9" opacity=".8"/><text x="400" y="540" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#2a3547">Inspection photo unavailable</text></svg>`;

export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  await requireAuth();
  const { filename } = await params;
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) return new NextResponse('Not found', { status: 404 });

  const photo = await getPhotoByLegacyUrl(`/photos/${filename}`);
  if (!photo || photo.original_object_key || photo.stamped_object_key) return new NextResponse('Not found', { status: 404 });

  try {
    const file = await readFile(path.join(process.cwd(), 'storage', 'photos', filename));
    const contentType = filename.toLowerCase().endsWith('.png')
      ? 'image/png'
      : filename.toLowerCase().endsWith('.webp')
        ? 'image/webp'
        : 'image/jpeg';
    return new NextResponse(file, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch {
    return new NextResponse(fallbackSvg, { headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'private, no-store' } });
  }
}
