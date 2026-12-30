import { getMany, getOne, execute, transaction } from '@/lib/db';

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
