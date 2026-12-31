import { getOne, getMany, execute } from '@/lib/db';
import { Site, StructureType, SiteStatus } from '@/lib/types';
import { getSession } from '@/lib/auth';

export interface SiteFilterOptions {
  search?: string;
  structureType?: StructureType | 'ALL';
  status?: SiteStatus | 'ALL';
  district?: string;
  taluka?: string;
  subdivisionId?: string;
  limit?: number;
  offset?: number;
  viewerId?: string;
}

export async function getSites(options: SiteFilterOptions = {}) {
  const { search, structureType, status, district, taluka, limit = 50, offset = 0, viewerId } = options;

  let sql = `
    SELECT 
      s.*,
      EXISTS (
        SELECT 1 FROM users viewer
        WHERE viewer.id = $1 AND viewer.is_active = TRUE AND (
          viewer.role = 'ADMIN' OR s.host_id = viewer.id OR s.created_by = viewer.id OR
          EXISTS (SELECT 1 FROM site_access_grants g WHERE g.site_id = s.id AND g.user_id = viewer.id AND g.revoked_at IS NULL)
        )
      ) AS can_access,
      COUNT(DISTINCT v.id)::int as visit_count,
      COUNT(DISTINCT i.id) FILTER (WHERE i.status != 'CLOSED')::int as open_issues_count,
      COUNT(DISTINCT i.id) FILTER (WHERE i.status = 'CLOSED')::int as closed_issues_count
    FROM sites s
    LEFT JOIN site_visits v ON s.id = v.site_id
    LEFT JOIN issues i ON s.id = i.site_id
    WHERE 1=1
  `;

  const params: unknown[] = [viewerId || null];
  let paramIdx = 2;

  if (search && search.trim() !== '') {
    const term = `%${search.trim()}%`;
    sql += ` AND (
      s.site_name ILIKE $${paramIdx} OR 
      s.site_code ILIKE $${paramIdx} OR 
      s.village ILIKE $${paramIdx} OR 
      s.taluka ILIKE $${paramIdx} OR 
      s.district ILIKE $${paramIdx} OR
      s.state ILIKE $${paramIdx} OR
      s.pincode ILIKE $${paramIdx} OR
      s.address ILIKE $${paramIdx}
    )`;
    params.push(term);
    paramIdx++;
  }

  if (structureType && structureType !== 'ALL') {
    sql += ` AND s.structure_type = $${paramIdx}`;
    params.push(structureType);
    paramIdx++;
  }

  if (status && status !== 'ALL') {
    sql += ` AND s.status = $${paramIdx}`;
    params.push(status);
    paramIdx++;
  }

  if (district) {
    sql += ` AND s.district = $${paramIdx}`;
    params.push(district);
    paramIdx++;
  }

  if (taluka) {
    sql += ` AND s.taluka = $${paramIdx}`;
    params.push(taluka);
    paramIdx++;
  }

  if (options.subdivisionId) {
    sql += ` AND s.subdivision_id = $${paramIdx}`;
    params.push(options.subdivisionId);
    paramIdx++;
  }

  sql += ` GROUP BY s.id ORDER BY s.created_at DESC LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`;
  params.push(limit, offset);

  return getMany<Site & { can_access: boolean; visit_count: number; open_issues_count: number; closed_issues_count: number }>(sql, params);
}

export async function getSiteById(id: string) {
  const viewer = await getSession();
  const sql = `
    SELECT 
      s.*,
      u.full_name as creator_name
    FROM sites s
    LEFT JOIN users u ON s.created_by = u.id
    WHERE s.id = $1
      AND EXISTS (
        SELECT 1 FROM users viewer
        WHERE viewer.id = $2 AND viewer.is_active = TRUE AND (
          viewer.role = 'ADMIN' OR s.host_id = viewer.id OR s.created_by = viewer.id OR
          EXISTS (SELECT 1 FROM site_access_grants g WHERE g.site_id = s.id AND g.user_id = viewer.id AND g.revoked_at IS NULL)
        )
      )
  `;
  return getOne<Site & { creator_name?: string }>(sql, [id, viewer?.id || null]);
}

export async function getSiteBasicById(id: string) {
  return getOne<Pick<Site, 'id' | 'site_code' | 'site_name' | 'village' | 'taluka' | 'district' | 'state' | 'pincode' | 'address' | 'status'>>(`
    SELECT id, site_code, site_name, village, taluka, district, state, pincode, address, status
    FROM sites WHERE id = $1
  `, [id]);
}

export async function getSiteProfileSummary(siteId: string) {
  const sql = `
    SELECT
      (SELECT COUNT(*)::int FROM site_visits WHERE site_id = $1) as total_visits,
      (SELECT COUNT(*)::int FROM issues WHERE site_id = $1 AND status != 'CLOSED') as open_issues,
      (SELECT COUNT(*)::int FROM issues WHERE site_id = $1 AND status = 'CLOSED') as closed_issues,
      (SELECT COUNT(*)::int FROM reinspections WHERE site_id = $1) as total_reinspections,
      (SELECT COUNT(*)::int FROM quality_tests WHERE site_id = $1) as total_tests,
      (SELECT COUNT(*)::int FROM reports WHERE site_id = $1) as total_reports,
      (SELECT COUNT(*)::int FROM site_photos WHERE site_id = $1) as total_photos,
      (SELECT COUNT(*)::int FROM documents WHERE site_id = $1) as total_documents,
      (SELECT COUNT(*)::int FROM measurements WHERE site_id = $1) as total_measurements
  `;
  return getOne<{
    total_visits: number;
    open_issues: number;
    closed_issues: number;
    total_reinspections: number;
    total_tests: number;
    total_reports: number;
    total_photos: number;
    total_documents: number;
    total_measurements: number;
  }>(sql, [siteId]);
}

export async function createSite(data: {
  siteCode: string;
  siteName: string;
  structureType: StructureType;
  description?: string;
  village?: string;
  taluka?: string;
  district?: string;
  state?: string;
  pincode?: string;
  latitude?: number | null;
  longitude?: number | null;
  address?: string;
  locationSource?: 'MANUAL' | 'SEARCH' | 'CURRENT_LOCATION';
  gpsAccuracyM?: number | null;
  status?: SiteStatus;
  userId: string;
  subdivisionId: string;
  soName: string;
  soMobile: string;
}) {
  const sql = `
    INSERT INTO sites (
      site_code, site_name, structure_type, description, village,
      taluka, district, state, pincode, latitude, longitude, address,
      location_source, gps_accuracy_m, status, created_by, host_id, subdivision_id, so_name, so_mobile
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $16, $17, $18, $19)
    RETURNING *
  `;
  const params = [
    data.siteCode,
    data.siteName,
    data.structureType,
    data.description || null,
    data.village || null,
    data.taluka || null,
    data.district || null,
    data.state || null,
    data.pincode || null,
    data.latitude ?? null,
    data.longitude ?? null,
    data.address || null,
    data.locationSource || 'MANUAL',
    data.gpsAccuracyM ?? null,
    data.status || 'ACTIVE',
    data.userId,
    data.subdivisionId,
    data.soName,
    data.soMobile,
  ];
  return getOne<Site>(sql, params);
}

export async function updateSite(id: string, data: Partial<Site>) {
  const fields: string[] = [];
  const params: unknown[] = [];
  let paramIdx = 1;

  if (data.site_name !== undefined) {
    fields.push(`site_name = $${paramIdx++}`);
    params.push(data.site_name);
  }
  if (data.structure_type !== undefined) {
    fields.push(`structure_type = $${paramIdx++}`);
    params.push(data.structure_type);
  }
  if (data.description !== undefined) {
    fields.push(`description = $${paramIdx++}`);
    params.push(data.description);
  }
  if (data.village !== undefined) {
    fields.push(`village = $${paramIdx++}`);
    params.push(data.village);
  }
  if (data.taluka !== undefined) {
    fields.push(`taluka = $${paramIdx++}`);
    params.push(data.taluka);
  }
  if (data.district !== undefined) {
    fields.push(`district = $${paramIdx++}`);
    params.push(data.district);
  }
  if (data.state !== undefined) {
    fields.push(`state = $${paramIdx++}`);
    params.push(data.state);
  }
  if (data.pincode !== undefined) {
    fields.push(`pincode = $${paramIdx++}`);
    params.push(data.pincode);
  }
  if (data.latitude !== undefined) {
    fields.push(`latitude = $${paramIdx++}`);
    params.push(data.latitude);
  }
  if (data.longitude !== undefined) {
    fields.push(`longitude = $${paramIdx++}`);
    params.push(data.longitude);
  }
  if (data.address !== undefined) {
    fields.push(`address = $${paramIdx++}`);
    params.push(data.address);
  }
  if (data.location_source !== undefined) {
    fields.push(`location_source = $${paramIdx++}`);
    params.push(data.location_source);
  }
  if (data.gps_accuracy_m !== undefined) {
    fields.push(`gps_accuracy_m = $${paramIdx++}`);
    params.push(data.gps_accuracy_m);
  }
  if (data.status !== undefined) {
    fields.push(`status = $${paramIdx++}`);
    params.push(data.status);
  }

  if (fields.length === 0) return getSiteById(id);

  fields.push(`updated_at = NOW()`);
  params.push(id);

  const sql = `UPDATE sites SET ${fields.join(', ')} WHERE id = $${paramIdx} RETURNING *`;
  return getOne<Site>(sql, params);
}

export async function deleteSite(id: string) {
  return execute('DELETE FROM sites WHERE id = $1', [id]);
}

export async function getSiteTimeline(siteId: string) {
  const visits = await getMany(`
    SELECT id, visit_date as date, 'visit' as type, ('Visit #' || visit_number || ' - ' || COALESCE(purpose, 'Site Visit')) as title, general_observation as description, status, ('/sites/' || site_id || '/visits/' || id) as link
    FROM site_visits WHERE site_id = $1
  `, [siteId]);

  const issues = await getMany(`
    SELECT id, reported_date as date, 'issue' as type, ('Issue: ' || title) as title, description, status, ('/sites/' || site_id || '/issues') as link
    FROM issues WHERE site_id = $1
  `, [siteId]);

  const reinspections = await getMany(`
    SELECT r.id, r.scheduled_date as date, 'reinspection' as type, ('Re-inspection for ' || i.title) as title, r.observation as description, COALESCE(r.result::text, 'PENDING') as status, ('/sites/' || r.site_id || '/issues') as link
    FROM reinspections r
    JOIN issues i ON r.issue_id = i.id
    WHERE r.site_id = $1
  `, [siteId]);

  const tests = await getMany(`
    SELECT id, COALESCE(test_date, created_at::date)::text as date, 'test' as type, ('Quality Test: ' || material || ' (' || test_type || ')') as title, remarks as description, result as status, ('/sites/' || site_id || '/tests') as link
    FROM quality_tests WHERE site_id = $1
  `, [siteId]);

  const reports = await getMany(`
    SELECT id, generated_at::date::text as date, 'report' as type, title, description, 'COMPLETED' as status, ('/sites/' || site_id || '/reports') as link
    FROM reports WHERE site_id = $1
  `, [siteId]);

  const combined = [...visits, ...issues, ...reinspections, ...tests, ...reports];
  combined.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return combined;
}
