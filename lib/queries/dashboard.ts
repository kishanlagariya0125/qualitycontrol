import { getOne, getMany } from '@/lib/db';
import { DashboardStats, SiteVisit, Issue, QualityTest, SitePhoto } from '@/lib/types';

export async function getDashboardStats(): Promise<DashboardStats> {
  const sql = `
    SELECT
      (SELECT COUNT(*)::int FROM sites) as "totalSites",
      (SELECT COUNT(*)::int FROM site_visits WHERE visit_date = CURRENT_DATE) as "todaysVisits",
      (SELECT COUNT(*)::int FROM site_visits WHERE next_inspection_date >= CURRENT_DATE AND next_inspection_date <= CURRENT_DATE + INTERVAL '7 days') as "upcomingVisits",
      (SELECT COUNT(*)::int FROM site_visits WHERE status = 'DRAFT' OR status = 'REQUIRES_REINSPECTION') as "pendingInspections",
      (SELECT COUNT(*)::int FROM issues WHERE status != 'CLOSED') as "openIssues",
      (SELECT COUNT(*)::int FROM reinspections WHERE completed_date IS NULL OR result != 'RESOLVED') as "reinspectionsDue",
      (SELECT COUNT(*)::int FROM quality_tests) as "testsConducted",
      (SELECT COUNT(*)::int FROM reports) as "totalReports"
  `;
  const res = await getOne<DashboardStats>(sql);
  return res || {
    totalSites: 0,
    todaysVisits: 0,
    upcomingVisits: 0,
    pendingInspections: 0,
    openIssues: 0,
    reinspectionsDue: 0,
    testsConducted: 0,
    totalReports: 0,
  };
}

export async function getTodaysVisits() {
  const sql = `
    SELECT 
      v.*,
      s.site_name,
      s.site_code,
      s.structure_type,
      s.village,
      u.full_name as officer_name
    FROM site_visits v
    JOIN sites s ON v.site_id = s.id
    LEFT JOIN users u ON v.officer_id = u.id
    WHERE v.visit_date = CURRENT_DATE
    ORDER BY v.created_at DESC
  `;
  return getMany<SiteVisit & { site_name: string; site_code: string; structure_type: string; village: string }>(sql);
}

export async function getUpcomingVisits(limit = 5) {
  const sql = `
    SELECT 
      v.*,
      s.site_name,
      s.site_code,
      s.structure_type,
      s.village,
      u.full_name as officer_name
    FROM site_visits v
    JOIN sites s ON v.site_id = s.id
    LEFT JOIN users u ON v.officer_id = u.id
    WHERE v.next_inspection_date >= CURRENT_DATE
    ORDER BY v.next_inspection_date ASC
    LIMIT $1
  `;
  return getMany<SiteVisit & { site_name: string; site_code: string; structure_type: string; village: string }>(sql, [limit]);
}

export async function getRecentInspections(limit = 6) {
  const sql = `
    SELECT 
      v.*,
      s.site_name,
      s.site_code,
      s.structure_type,
      u.full_name as officer_name
    FROM site_visits v
    JOIN sites s ON v.site_id = s.id
    LEFT JOIN users u ON v.officer_id = u.id
    ORDER BY v.visit_date DESC, v.created_at DESC
    LIMIT $1
  `;
  return getMany<SiteVisit & { site_name: string; site_code: string; structure_type: string }>(sql, [limit]);
}

export async function getOpenIssues(limit = 6) {
  const sql = `
    SELECT 
      i.*,
      s.site_name,
      s.site_code,
      u.full_name as reporter_name
    FROM issues i
    JOIN sites s ON i.site_id = s.id
    LEFT JOIN users u ON i.reported_by = u.id
    WHERE i.status != 'CLOSED'
    ORDER BY 
      CASE i.severity
        WHEN 'CRITICAL' THEN 1
        WHEN 'HIGH' THEN 2
        WHEN 'MEDIUM' THEN 3
        WHEN 'LOW' THEN 4
      END,
      i.created_at DESC
    LIMIT $1
  `;
  return getMany<Issue & { site_name: string; site_code: string }>(sql, [limit]);
}

export async function getPendingFailedTests(limit = 5) {
  const sql = `
    SELECT 
      t.*,
      s.site_name,
      s.site_code
    FROM quality_tests t
    JOIN sites s ON t.site_id = s.id
    WHERE t.result = 'FAIL' OR t.result = 'PENDING'
    ORDER BY t.created_at DESC
    LIMIT $1
  `;
  return getMany<QualityTest & { site_name: string; site_code: string }>(sql, [limit]);
}

export async function getRecentPhotos(limit = 8) {
  const sql = `
    SELECT 
      p.*,
      s.site_name
    FROM site_photos p
    JOIN sites s ON p.site_id = s.id
    ORDER BY p.created_at DESC
    LIMIT $1
  `;
  return getMany<SitePhoto & { site_name: string }>(sql, [limit]);
}

export async function getMapSites() {
  const sql = `
    SELECT 
      s.id,
      s.site_code,
      s.site_name,
      s.structure_type,
      s.village,
      s.taluka,
      s.district,
      s.state,
      s.pincode,
      s.address,
      s.latitude,
      s.longitude,
      s.status,
      s.last_inspection_date,
      COUNT(i.id) FILTER (WHERE i.status != 'CLOSED')::int as open_issues_count
    FROM sites s
    LEFT JOIN issues i ON s.id = i.site_id
    WHERE s.latitude BETWEEN -90 AND 90
      AND s.longitude BETWEEN -180 AND 180
    GROUP BY s.id
  `;
  return getMany<{
    id: string;
    site_code: string;
    site_name: string;
    structure_type: string;
    village: string;
    taluka: string;
    district: string | null;
    state: string | null;
    pincode: string | null;
    address: string | null;
    latitude: number;
    longitude: number;
    status: string;
    last_inspection_date: string | null;
    open_issues_count: number;
  }>(sql);
}

export async function getSiteLocationStats() {
  return getMany<{ total_sites: number; mapped_sites: number; unmapped_sites: number }>(`
    SELECT
      COUNT(*)::int AS total_sites,
      COUNT(*) FILTER (WHERE latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180)::int AS mapped_sites,
      COUNT(*) FILTER (WHERE latitude IS NULL OR longitude IS NULL OR NOT (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180))::int AS unmapped_sites
    FROM sites
  `);
}

export async function getUnreadNotifications(userId: string) {
  const sql = `
    SELECT * FROM notifications
    WHERE user_id = $1 AND is_read = false
    ORDER BY created_at DESC
    LIMIT 10
  `;
  return getMany(sql, [userId]);
}
