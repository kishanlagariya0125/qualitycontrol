import { getOne, getMany, execute } from '@/lib/db';
import { SitePhoto, PhotoCategory, PhotoLocationSource } from '@/lib/types';

export interface PhotoFilterOptions {
  siteId?: string;
  visitId?: string;
  category?: PhotoCategory | 'ALL';
  limit?: number;
}

export async function getPhotos(options: PhotoFilterOptions = {}) {
  const { siteId, visitId, category, limit = 100 } = options;

  let sql = `
    SELECT 
      p.*,
      s.site_name,
      v.visit_number,
      CASE WHEN p.original_object_key IS NOT NULL THEN '/photos/view/' || p.id || '?variant=original' ELSE NULL END AS original_url
    FROM site_photos p
    JOIN sites s ON p.site_id = s.id
    LEFT JOIN site_visits v ON p.visit_id = v.id
    WHERE 1=1
  `;

  const params: unknown[] = [];
  let paramIdx = 1;

  if (siteId) {
    sql += ` AND p.site_id = $${paramIdx++}`;
    params.push(siteId);
  }

  if (visitId) {
    sql += ` AND p.visit_id = $${paramIdx++}`;
    params.push(visitId);
  }

  if (category && category !== 'ALL') {
    sql += ` AND p.category = $${paramIdx++}`;
    params.push(category);
  }

  sql += ` ORDER BY p.created_at DESC LIMIT $${paramIdx}`;
  params.push(limit);

  return getMany<SitePhoto & { site_name?: string; visit_number?: number }>(sql, params);
}

export async function getPhotoForAccess(photoId: string, siteId?: string) {
  return getOne<SitePhoto & { site_name: string; visit_number: number | null }>(`
    SELECT p.*, s.site_name, v.visit_number
    FROM site_photos p
    JOIN sites s ON p.site_id = s.id
    LEFT JOIN site_visits v ON p.visit_id = v.id
    WHERE p.id = $1
      AND ($2::uuid IS NULL OR p.site_id = $2::uuid)
  `, [photoId, siteId || null]);
}

export async function getPhotoByLegacyUrl(fileUrl: string) {
  return getOne<SitePhoto & { site_name: string; visit_number: number | null }>(`
    SELECT p.*, s.site_name, v.visit_number
    FROM site_photos p
    JOIN sites s ON p.site_id = s.id
    LEFT JOIN site_visits v ON p.visit_id = v.id
    WHERE p.file_url = $1
  `, [fileUrl]);
}

export async function getPhotoUploadContext(siteId: string, visitId?: string) {
  return getOne<{
    site_id: string;
    visit_id: string | null;
    site_name: string;
    visit_number: number | null;
  }>(`
    SELECT s.id AS site_id, v.id AS visit_id, s.site_name, v.visit_number
    FROM sites s
    LEFT JOIN site_visits v ON v.site_id = s.id AND ($2::uuid IS NULL OR v.id = $2::uuid)
    WHERE s.id = $1
  `, [siteId, visitId || null]);
}

export async function createPhoto(data: {
  id?: string;
  siteId: string;
  visitId?: string;
  fileUrl: string;
  fileName?: string;
  category?: PhotoCategory;
  description?: string;
  latitude?: number | null;
  longitude?: number | null;
  capturedAt?: string;
  accuracyMeters?: number | null;
  locationSource?: PhotoLocationSource;
  capturedAddress?: string | null;
  originalObjectKey?: string | null;
  stampedObjectKey?: string | null;
}) {
  if (data.visitId) {
    const visit = await getOne<{ id: string }>('SELECT id FROM site_visits WHERE id = $1 AND site_id = $2', [data.visitId, data.siteId]);
    if (!visit) throw new Error('Visit does not belong to site');
  }
  const sql = `
    INSERT INTO site_photos (
      id, site_id, visit_id, file_url, file_name, category,
      description, latitude, longitude, captured_at, accuracy_meters,
      location_source, captured_address, original_object_key, stamped_object_key
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
    RETURNING *
  `;
  return getOne<SitePhoto>(sql, [
    data.id || undefined,
    data.siteId,
    data.visitId || null,
    data.fileUrl,
    data.fileName || null,
    data.category || 'OTHER',
    data.description || null,
    data.latitude ?? null,
    data.longitude ?? null,
    data.capturedAt || new Date().toISOString(),
    data.accuracyMeters ?? null,
    data.locationSource || 'LEGACY',
    data.capturedAddress || null,
    data.originalObjectKey || null,
    data.stampedObjectKey || null,
  ]);
}

export async function deletePhoto(photoId: string) {
  return execute('DELETE FROM site_photos WHERE id = $1', [photoId]);
}
