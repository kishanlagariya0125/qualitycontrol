'use server';

import { revalidatePath } from 'next/cache';
import fs from 'fs/promises';
import path from 'path';
import { requireRole } from '@/lib/auth';
import { createPhoto, deletePhoto } from '@/lib/queries/photos';
import { PhotoCategory } from '@/lib/types';
import { ActionState } from '@/lib/types';
import { photoCategories } from '@/lib/validations';
import { isUuid } from '@/lib/format';

function hasValidImageSignature(buffer: Buffer, mimeType: string): boolean {
  if (mimeType === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (mimeType === 'image/webp') {
    return buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  }
  return false;
}

export async function uploadPhotoAction(siteId: string, visitId: string | undefined, _prevState: ActionState | null, formData: FormData): Promise<ActionState | never> {
  await requireRole(['ADMIN', 'OFFICER']);

  const file = formData.get('file') as File | null;
  const category = (formData.get('category') as PhotoCategory) || 'OTHER';
  const description = (formData.get('description') as string) || undefined;
  const latitude = formData.get('latitude') ? parseFloat(formData.get('latitude') as string) : undefined;
  const longitude = formData.get('longitude') ? parseFloat(formData.get('longitude') as string) : undefined;

  if (!isUuid(siteId) || (visitId && !isUuid(visitId)) || !file || file.size === 0) {
    return { error: 'Photo file is required' };
  }

  // Validate image file type
  if (!photoCategories.includes(category) || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return { error: 'Only image files (JPEG, PNG, WEBP) are allowed' };
  }

  // Maximum file size 10MB
  if (file.size > 10 * 1024 * 1024) {
    return { error: 'Image size exceeds 10MB limit' };
  }

  let filePath: string | undefined;
  try {
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (!hasValidImageSignature(buffer, file.type)) {
      return { error: 'The uploaded file is not a valid image.' };
    }

    // Keep uploaded inspection photos outside the public static tree. They are
    // served through the authenticated /photos/[filename] route.
    const uploadDir = path.join(process.cwd(), 'storage', 'photos');
    await fs.mkdir(uploadDir, { recursive: true });

    const ext = file.type === 'image/png' ? '.png' : file.type === 'image/webp' ? '.webp' : '.jpg';
    const fileName = `qc_${siteId.slice(0, 8)}_${Date.now()}${ext}`;
    filePath = path.join(uploadDir, fileName);

    await fs.writeFile(filePath, buffer);
    const fileUrl = `/photos/${fileName}`;

    await createPhoto({
      siteId,
      visitId: visitId || undefined,
      fileUrl,
      fileName: file.name,
      category,
      description,
      latitude,
      longitude,
    });
  } catch (error: unknown) {
    console.error('Upload photo error:', error);
    if (filePath) await fs.unlink(filePath).catch(() => undefined);
    return { error: 'Failed to save photo.' };
  }

  revalidatePath(`/sites/${siteId}`);
  if (visitId) revalidatePath(`/sites/${siteId}/visits/${visitId}`);
  revalidatePath(`/sites/${siteId}/photos`);
  return { success: true };
}

export async function deletePhotoAction(photoId: string, siteId: string) {
  await requireRole(['ADMIN', 'OFFICER']);
  await deletePhoto(photoId);
  revalidatePath(`/sites/${siteId}/photos`);
  revalidatePath(`/sites/${siteId}`);
  return { success: true };
}
