import { getOne, getMany, execute } from '@/lib/db';
import { SitePhoto, PhotoCategory } from '@/lib/types';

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
      v.visit_number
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

export async function createPhoto(data: {
  siteId: string;
  visitId?: string;
  fileUrl: string;
  fileName?: string;
  category?: PhotoCategory;
  description?: string;
  latitude?: number | null;
  longitude?: number | null;
  capturedAt?: string;
}) {
  if (data.visitId) {
    const visit = await getOne<{ id: string }>('SELECT id FROM site_visits WHERE id = $1 AND site_id = $2', [data.visitId, data.siteId]);
    if (!visit) throw new Error('Visit does not belong to site');
  }
  const sql = `
    INSERT INTO site_photos (
      site_id, visit_id, file_url, file_name, category,
      description, latitude, longitude, captured_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *
  `;
  return getOne<SitePhoto>(sql, [
    data.siteId,
    data.visitId || null,
    data.fileUrl,
    data.fileName || null,
    data.category || 'OTHER',
    data.description || null,
    data.latitude ?? null,
    data.longitude ?? null,
    data.capturedAt || new Date().toISOString(),
  ]);
}

export async function deletePhoto(photoId: string) {
  return execute('DELETE FROM site_photos WHERE id = $1', [photoId]);
}
