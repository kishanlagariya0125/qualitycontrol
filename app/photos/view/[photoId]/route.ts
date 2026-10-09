import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { getPhotoForAccess } from '@/lib/queries/photos';
import { getR2Object } from '@/lib/r2';
import { isUuid } from '@/lib/format';

export const runtime = 'nodejs';

export async function GET(request: Request, { params }: { params: Promise<{ photoId: string }> }) {
  await requireAuth();
  const { photoId } = await params;
  if (!isUuid(photoId)) return new NextResponse('Not found', { status: 404 });

  const photo = await getPhotoForAccess(photoId);
  if (!photo) return new NextResponse('Not found', { status: 404 });

  const variant = new URL(request.url).searchParams.get('variant') === 'original' ? 'original' : 'stamped';
  const objectKey = variant === 'original' ? photo.original_object_key : photo.stamped_object_key;
  if (!objectKey) return new NextResponse('Not found', { status: 404 });

  try {
    const object = await getR2Object(objectKey);
    return new NextResponse(object.body, {
      headers: {
        'Content-Type': object.contentType,
        'Cache-Control': 'private, no-store',
        'Content-Disposition': 'inline',
      },
    });
  } catch {
    return new NextResponse('Photo unavailable', { status: 404 });
  }
}
