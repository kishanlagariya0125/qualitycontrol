import { getMany, getOne, execute, transaction } from '@/lib/db';

export async function getSubdivisionsForUser(userId: string, role: string) {
  return getMany<{
    id: string; name: string; deputy_name: string; deputy_mobile: string; created_by: string; site_count: number;
  }>(`
    SELECT d.*, COUNT(s.id)::int AS site_count
    FROM subdivisions d LEFT JOIN sites s ON s.subdivision_id = d.id
    WHERE $2 = 'ADMIN' OR d.created_by = $1
    GROUP BY d.id ORDER BY d.name
  `, [userId, role]);
}

export async function createSubdivision(data: { name: string; deputyName: string; deputyMobile: string; createdBy: string }) {
  return getOne(`
    INSERT INTO subdivisions (name, deputy_name, deputy_mobile, created_by)
    VALUES ($1, $2, $3, $4) RETURNING *
  `, [data.name, data.deputyName, data.deputyMobile, data.createdBy]);
}

export async function getSubdivisionById(id: string, userId: string, role: string) {
  return getOne(`
    SELECT d.*, u.full_name AS creator_name
    FROM subdivisions d JOIN users u ON u.id = d.created_by
    WHERE d.id = $1 AND ($3 = 'ADMIN' OR d.created_by = $2)
  `, [id, userId, role]);
}

export async function getSitesForSubdivision(id: string) {
  return getMany(`SELECT * FROM sites WHERE subdivision_id = $1 ORDER BY site_name`, [id]);
}

export type SiteAccessRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'REVOKED';

export async function canAccessSite(siteId: string, userId: string) {
  const result = await getOne<{ allowed: boolean }>(`
    SELECT EXISTS (
      SELECT 1 FROM sites s
      JOIN users u ON u.id = $2 AND u.is_active = TRUE
      WHERE s.id = $1 AND (
        u.role = 'ADMIN' OR s.host_id = u.id OR s.created_by = u.id OR
        EXISTS (SELECT 1 FROM site_access_grants g WHERE g.site_id = s.id AND g.user_id = u.id AND g.revoked_at IS NULL)
      )
    ) AS allowed
  `, [siteId, userId]);
  return result?.allowed === true;
}

export async function grantSiteAccess(siteId: string, email: string, grantedBy: string) {
  const normalizedEmail = email.trim().toLowerCase();
  return transaction(async (tx) => {
    const user = await tx.getOne<{ id: string }>('SELECT id FROM users WHERE lower(email) = $1 AND is_active = TRUE', [normalizedEmail]);
    return tx.getOne(`
      INSERT INTO site_access_grants (site_id, user_id, email, granted_by)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (site_id, email) DO UPDATE SET
        user_id = EXCLUDED.user_id,
        granted_by = EXCLUDED.granted_by,
        granted_at = NOW(),
        revoked_at = NULL
      RETURNING *
    `, [siteId, user?.id || null, normalizedEmail, grantedBy]);
  });
}

export async function grantSiteEmails(siteId: string, emails: string[], grantedBy: string) {
  for (const email of [...new Set(emails.map((value) => value.trim().toLowerCase()).filter(Boolean))]) {
    await grantSiteAccess(siteId, email, grantedBy);
  }
}

export async function requestSiteAccess(siteId: string, requesterId: string) {
  return getOne(`
    INSERT INTO site_access_requests (site_id, requester_id)
    VALUES ($1, $2)
    ON CONFLICT (site_id, requester_id) DO UPDATE SET status = 'PENDING', reviewed_by = NULL, reviewed_at = NULL
    RETURNING *
  `, [siteId, requesterId]);
}

export async function getSiteAccessRequestStatus(siteId: string, requesterId: string) {
  const row = await getOne<{ status: SiteAccessRequestStatus }>(`
    SELECT status FROM site_access_requests
    WHERE site_id = $1 AND requester_id = $2
    ORDER BY created_at DESC LIMIT 1
  `, [siteId, requesterId]);
  return row?.status || null;
}

export async function getSiteAccessRequestsForHost(hostId: string) {
  return getMany(`
    SELECT r.*, s.site_name, s.site_code, u.full_name AS requester_name, u.email AS requester_email
    FROM site_access_requests r
    JOIN sites s ON s.id = r.site_id
    JOIN users u ON u.id = r.requester_id
    WHERE s.host_id = $1 AND r.status = 'PENDING'
    ORDER BY r.created_at DESC
  `, [hostId]);
}

export async function getSiteHostId(siteId: string) {
  const row = await getOne<{ host_id: string | null }>('SELECT host_id FROM sites WHERE id = $1', [siteId]);
  return row?.host_id || null;
}

export async function getSiteHostContact(siteId: string) {
  return getOne<{ email: string; full_name: string; site_name: string; site_code: string }>(`
    SELECT u.email, u.full_name, s.site_name, s.site_code
    FROM sites s JOIN users u ON u.id = s.host_id
    WHERE s.id = $1 AND u.is_active = TRUE
  `, [siteId]);
}

export async function reviewSiteAccessRequest(requestId: string, hostId: string, status: 'APPROVED' | 'REJECTED') {
  const result = await getOne<{ id: string; site_id: string; requester_id: string }>(`
    UPDATE site_access_requests r
    SET status = $1, reviewed_by = $2, reviewed_at = NOW()
    FROM sites s
    WHERE r.id = $3 AND r.site_id = s.id AND s.host_id = $2 AND r.status = 'PENDING'
    RETURNING r.*
  `, [status, hostId, requestId]);
  if (result && status === 'APPROVED') {
    const requester = await getOne<{ email: string }>('SELECT email FROM users WHERE id = $1', [result.requester_id]);
    if (requester) await grantSiteAccess(result.site_id, requester.email, hostId);
  }
  return result;
}

export async function revokeSiteAccess(siteId: string, email: string, hostId: string) {
  return getOne(`
    UPDATE site_access_grants g
    SET revoked_at = NOW()
    FROM sites s
    WHERE g.site_id = $1 AND lower(g.email) = lower($2) AND s.id = g.site_id AND s.host_id = $3
    RETURNING g.*
  `, [siteId, email, hostId]);
}

export async function getSiteGrantsForHost(siteId: string, hostId: string) {
  return getMany<{ email: string; granted_at: string }>(`
    SELECT g.email, g.granted_at FROM site_access_grants g
    JOIN sites s ON s.id = g.site_id
    WHERE g.site_id = $1 AND s.host_id = $2 AND g.revoked_at IS NULL
    ORDER BY g.granted_at DESC
  `, [siteId, hostId]);
}

export async function pinSite(userId: string, siteId: string) {
  return execute('INSERT INTO dashboard_site_pins (user_id, site_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [userId, siteId]);
}

export async function unpinSite(userId: string, siteId: string) {
  return execute('DELETE FROM dashboard_site_pins WHERE user_id = $1 AND site_id = $2', [userId, siteId]);
}

export async function getPinnedSiteIds(userId: string) {
  const rows = await getMany<{ site_id: string }>('SELECT site_id FROM dashboard_site_pins WHERE user_id = $1', [userId]);
  return rows.map((row) => row.site_id);
}

export type OfficerRoleRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export async function getLatestOfficerRoleRequest(userId: string) {
  return getOne<{ id: string; status: OfficerRoleRequestStatus; requested_at: string; reviewed_at: string | null }>(`
    SELECT id, status, requested_at, reviewed_at
    FROM officer_role_requests WHERE user_id = $1
    ORDER BY requested_at DESC LIMIT 1
  `, [userId]);
}

export async function createOfficerRoleRequest(userId: string) {
  const recent = await getOne<{ id: string; status: OfficerRoleRequestStatus; requested_at: string }>(`
    SELECT id, status, requested_at FROM officer_role_requests
    WHERE user_id = $1 AND requested_at > NOW() - INTERVAL '24 hours'
    ORDER BY requested_at DESC LIMIT 1
  `, [userId]);
  if (recent) return { request: recent, cooldown: true };
  const request = await getOne<{ id: string; status: OfficerRoleRequestStatus; requested_at: string }>(`
    INSERT INTO officer_role_requests (user_id) VALUES ($1)
    RETURNING id, status, requested_at
  `, [userId]);
  return { request, cooldown: false };
}

export async function getAdminContacts() {
  return getMany<{ id: string; email: string; full_name: string }>(`
    SELECT id, email, full_name FROM users
    WHERE role = 'ADMIN' AND is_active = TRUE ORDER BY email
  `);
}

export async function getPendingOfficerRoleRequests() {
  return getMany<{
    id: string; user_id: string; email: string; full_name: string; first_name: string | null; middle_name: string | null; last_name: string | null; hrpn_number: string | null; phone: string | null; office_name: string | null; requested_at: string;
  }>(`
    SELECT r.id, r.user_id, u.email, u.full_name, u.first_name, u.middle_name, u.last_name, u.hrpn_number, u.phone, u.office_name, r.requested_at
    FROM officer_role_requests r JOIN users u ON u.id = r.user_id
    WHERE r.status = 'PENDING' AND u.is_active = TRUE
    ORDER BY r.requested_at ASC
  `);
}

export async function getUserProfilesForAdmin() {
  return getMany<{
    id: string; email: string; full_name: string; role: 'ADMIN' | 'OFFICER' | 'VIEWER';
    first_name: string | null; middle_name: string | null; last_name: string | null;
    hrpn_number: string | null; phone: string | null; office_name: string | null; is_active: boolean;
  }>(`
    SELECT id, email, full_name, role, first_name, middle_name, last_name, hrpn_number, phone, office_name, is_active
    FROM users ORDER BY created_at DESC
  `);
}

export async function reviewOfficerRoleRequest(requestId: string, adminId: string, status: 'APPROVED' | 'REJECTED') {
  return transaction(async (tx) => {
    const request = await tx.getOne<{ id: string; user_id: string }>(`
      UPDATE officer_role_requests r SET status = $1, reviewed_by = $2, reviewed_at = NOW()
      FROM users a WHERE r.id = $3 AND a.id = $2 AND a.role = 'ADMIN' AND r.status = 'PENDING'
      RETURNING r.id, r.user_id
    `, [status, adminId, requestId]);
    if (request && status === 'APPROVED') {
      await tx.query("UPDATE users SET role = 'OFFICER', updated_at = NOW() WHERE id = $1", [request.user_id]);
    }
    return request;
  });
}
