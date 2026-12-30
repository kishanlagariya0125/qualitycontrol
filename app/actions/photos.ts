'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { createPhoto, deletePhoto, getPhotoForAccess, getPhotoUploadContext } from '@/lib/queries/photos';
import { deleteR2Objects, putR2Object } from '@/lib/r2';
import { createGeoStampedImage } from '@/lib/photo-stamp';
import { ActionState, PhotoCategory, PhotoLocationSource } from '@/lib/types';
import { photoCategories } from '@/lib/validations';
import { isUuid } from '@/lib/format';

const photoLocationSources: PhotoLocationSource[] = ['CURRENT_LOCATION', 'SEARCH', 'MAP_ADJUSTED', 'UNAVAILABLE'];

function detectImageType(buffer: Buffer): { mimeType: string; extension: string } | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: 'image/jpeg', extension: '.jpg' };
  }
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { mimeType: 'image/png', extension: '.png' };
  }
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return { mimeType: 'image/webp', extension: '.webp' };
  }
  return null;
}

function readText(formData: FormData, name: string, maxLength: number) {
  const value = formData.get(name);
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim();
  return normalized ? normalized.slice(0, maxLength) : undefined;
}

function readCoordinate(formData: FormData, name: string) {
  const value = readText(formData, name, 50);
  if (!value) return null;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function readAccuracy(formData: FormData) {
  const value = readCoordinate(formData, 'gpsAccuracyM');
  return value !== null && value >= 0 && value <= 100000 ? value : null;
}

function safeFileName(fileName: string, extension: string) {
  const cleaned = fileName.replace(/[^a-zA-Z0-9._ -]/g, '_').trim().slice(0, 180);
  return cleaned || `inspection-photo${extension}`;
}

function getLocationSource(formData: FormData): PhotoLocationSource {
  const value = readText(formData, 'locationSource', 30) as PhotoLocationSource | undefined;
  return value && photoLocationSources.includes(value) ? value : 'UNAVAILABLE';
}

export async function uploadPhotoAction(siteId: string, visitId: string | undefined, _prevState: ActionState | null, formData: FormData): Promise<ActionState | never> {
  const user = await requireRole(['ADMIN', 'OFFICER']);
  const file = formData.get('file');
  const category = (readText(formData, 'category', 40) || 'OTHER') as PhotoCategory;
  const description = readText(formData, 'description', 2000);
  const locationSource = getLocationSource(formData);
  const locationConfirmed = formData.get('locationConfirmed') === 'true';
  const latitude = readCoordinate(formData, 'latitude');
  const longitude = readCoordinate(formData, 'longitude');
  const accuracyMeters = readAccuracy(formData);

  if (!isUuid(siteId) || (visitId && !isUuid(visitId)) || !(file instanceof File) || file.size === 0) {
    return { error: 'Photo file is required' };
  }

  if (!photoCategories.includes(category)) {
    return { error: 'Please select a valid photo category.' };
  }

  if (file.size > 3.5 * 1024 * 1024) {
    return { error: 'Image is too large for production upload. Please choose the photo again so it can be optimized.' };
  }

  const context = await getPhotoUploadContext(siteId, visitId);
  if (!context || (visitId && context.visit_id !== visitId)) {
    return { error: 'The selected visit could not be verified for this site.' };
  }

  if (locationSource === 'UNAVAILABLE') {
    if (!locationConfirmed) return { error: 'Please explicitly confirm that location is unavailable before uploading.' };
  } else {
    if (latitude === null || longitude === null || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      return { error: 'A valid latitude and longitude are required for this location source.' };
    }
    if (!locationConfirmed) return { error: 'Please review and confirm the photo location before uploading.' };
    if (accuracyMeters !== null && accuracyMeters > 1000) {
      return { error: 'Location accuracy is too low. Please retry, search, adjust the map, or continue without location.' };
    }
  }

  const capturedAddress = locationSource === 'UNAVAILABLE'
    ? null
    : readText(formData, 'address', 1000);
  const village = locationSource === 'UNAVAILABLE' ? null : readText(formData, 'village', 200);
  const taluka = locationSource === 'UNAVAILABLE' ? null : readText(formData, 'taluka', 200);
  const district = locationSource === 'UNAVAILABLE' ? null : readText(formData, 'district', 200);
  const state = locationSource === 'UNAVAILABLE' ? null : readText(formData, 'state', 100);
  const pincode = locationSource === 'UNAVAILABLE' ? null : readText(formData, 'pincode', 20);
  if (pincode && !/^\d{6}$/.test(pincode)) return { error: 'Pincode must be a valid 6-digit Indian pincode.' };
  const locationText = [village, taluka, district, state].filter(Boolean).join(', ');
  const areaAddress = [locationText, pincode].filter(Boolean).join(' - ');
  const addressForStamp = capturedAddress || areaAddress;

  let originalObjectKey: string | undefined;
  let stampedObjectKey: string | undefined;
  const uploadedKeys: string[] = [];

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectImageType(buffer);
    if (!detected) return { error: 'Only valid JPEG, PNG, or WEBP image files are allowed.' };
    if (file.type && file.type !== detected.mimeType) return { error: 'The uploaded image type does not match its contents.' };

    const photoId = randomUUID();
    const objectId = randomUUID();
    const visitFolder = visitId || 'site';
    originalObjectKey = `photos/${siteId}/${visitFolder}/original/${objectId}${detected.extension}`;
    stampedObjectKey = `photos/${siteId}/${visitFolder}/stamped/${objectId}.jpg`;
    const capturedAt = new Date();

    const stampedBuffer = await createGeoStampedImage(buffer, {
      siteName: context.site_name,
      visitNumber: context.visit_number || 0,
      village,
      taluka,
      district,
      state,
      pincode,
      address: addressForStamp,
      description,
      latitude: locationSource === 'UNAVAILABLE' ? null : latitude,
      longitude: locationSource === 'UNAVAILABLE' ? null : longitude,
      accuracyMeters: locationSource === 'CURRENT_LOCATION' ? accuracyMeters : null,
      capturedAt,
      officerName: user.fullName,
      locationSource,
    });

    await putR2Object(originalObjectKey, buffer, detected.mimeType);
    uploadedKeys.push(originalObjectKey);
    await putR2Object(stampedObjectKey, stampedBuffer, 'image/jpeg');
    uploadedKeys.push(stampedObjectKey);

    const created = await createPhoto({
      id: photoId,
      siteId,
      visitId,
      fileUrl: `/photos/view/${photoId}?variant=stamped`,
      fileName: safeFileName(file.name, detected.extension),
      category,
      description,
      latitude: locationSource === 'UNAVAILABLE' ? null : latitude,
      longitude: locationSource === 'UNAVAILABLE' ? null : longitude,
      capturedAt: capturedAt.toISOString(),
      accuracyMeters: locationSource === 'CURRENT_LOCATION' ? accuracyMeters : null,
      locationSource,
      capturedAddress: addressForStamp || null,
      originalObjectKey,
      stampedObjectKey,
    });

    if (!created) throw new Error('Photo metadata was not created');
  } catch (error: unknown) {
    console.error('Upload photo error:', error instanceof Error ? error.message : 'Unknown upload failure');
    if (uploadedKeys.length > 0) await deleteR2Objects(uploadedKeys).catch(() => undefined);
    return { error: 'Failed to process or save the photo. Please retry.' };
  }

  revalidatePath(`/sites/${siteId}`);
  if (visitId) revalidatePath(`/sites/${siteId}/visits/${visitId}`);
  revalidatePath(`/sites/${siteId}/photos`);
  return { success: true };
}

export async function deletePhotoAction(photoId: string, siteId: string) {
  await requireRole(['ADMIN', 'OFFICER']);
  if (!isUuid(photoId) || !isUuid(siteId)) return { error: 'Invalid photo.' };

  const photo = await getPhotoForAccess(photoId, siteId);
  if (!photo) return { error: 'Photo not found.' };

  const objectKeys = [photo.original_object_key, photo.stamped_object_key].filter(Boolean) as string[];
  try {
    if (objectKeys.length > 0) await deleteR2Objects(objectKeys);
    await deletePhoto(photoId);
  } catch (error: unknown) {
    console.error('Delete photo error:', error instanceof Error ? error.message : 'Unknown deletion failure');
    return { error: 'Failed to delete the photo. Please retry.' };
  }

  revalidatePath(`/sites/${siteId}/photos`);
  revalidatePath(`/sites/${siteId}`);
  if (photo.visit_id) revalidatePath(`/sites/${siteId}/visits/${photo.visit_id}`);
  return { success: true };
}
