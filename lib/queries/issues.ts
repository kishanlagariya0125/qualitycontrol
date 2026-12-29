import { getOne, getMany, transaction } from '@/lib/db';
import { Issue, IssueUpdate, Reinspection, IssueStatus, IssueSeverity, ReinspectionResult } from '@/lib/types';
import { generateIssueCode } from '@/lib/format';

export async function getIssuesBySiteId(siteId: string) {
  const sql = `
    SELECT 
      i.*,
      u.full_name as reporter_name,
      v.visit_number
    FROM issues i
    LEFT JOIN users u ON i.reported_by = u.id
    LEFT JOIN site_visits v ON i.visit_id = v.id
    WHERE i.site_id = $1
    ORDER BY i.created_at DESC
  `;
  return getMany<Issue & { visit_number?: number }>(sql, [siteId]);
}

export async function getIssueById(issueId: string) {
  const sql = `
    SELECT 
      i.*,
      u.full_name as reporter_name,
      s.site_name,
      s.site_code,
      v.visit_number
    FROM issues i
    JOIN sites s ON i.site_id = s.id
    LEFT JOIN users u ON i.reported_by = u.id
    LEFT JOIN site_visits v ON i.visit_id = v.id
    WHERE i.id = $1
  `;
  return getOne<Issue>(sql, [issueId]);
}

export async function createIssue(data: {
  siteId: string;
  visitId?: string;
  title: string;
  description?: string;
  category?: string;
  severity?: IssueSeverity;
  locationOrChainage?: string;
  recommendedAction?: string;
  targetDate?: string;
  userId: string;
}) {
  return transaction(async (tx) => {
    if (data.visitId) {
      const visit = await tx.getOne<{ id: string }>('SELECT id FROM site_visits WHERE id = $1 AND site_id = $2', [data.visitId, data.siteId]);
      if (!visit) throw new Error('Visit does not belong to site');
    }
    const issueCode = generateIssueCode();
    const sql = `
      INSERT INTO issues (
        issue_code, site_id, visit_id, title, description, category,
        severity, location_or_chainage, recommended_action, target_date,
        status, reported_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'OPEN', $11)
      RETURNING *
    `;
    const issue = await tx.getOne<Issue>(sql, [
      issueCode,
      data.siteId,
      data.visitId || null,
      data.title,
      data.description || null,
      data.category || null,
      data.severity || 'MEDIUM',
      data.locationOrChainage || null,
      data.recommendedAction || null,
      data.targetDate || null,
      data.userId,
    ]);

    if (!issue) throw new Error('Failed to create issue');

    // Create initial timeline entry
    await tx.query(`
      INSERT INTO issue_updates (
        issue_id, update_type, description, old_status, new_status, updated_by
      ) VALUES ($1, 'REPORTED', $2, NULL, 'OPEN', $3)
    `, [issue.id, `Issue reported: ${data.title}`, data.userId]);

    return issue;
  });
}

export async function updateIssueStatus(
  issueId: string,
  siteId: string,
  newStatus: IssueStatus,
  description: string,
  userId: string,
  resolutionNotes?: string
) {
  return transaction(async (tx) => {
    const current = await tx.getOne<Issue>('SELECT * FROM issues WHERE id = $1 AND site_id = $2', [issueId, siteId]);
    if (!current) throw new Error('Issue not found');

    const oldStatus = current.status;

    let updateSql = `UPDATE issues SET status = $1, updated_at = NOW()`;
    const params: unknown[] = [newStatus];
    let idx = 2;

    if (newStatus === 'CLOSED') {
      updateSql += `, status = 'CLOSED', resolved_date = CURRENT_DATE`;
      if (resolutionNotes) {
        updateSql += `, resolution_notes = $${idx++}`;
        params.push(resolutionNotes);
      }
    }

    updateSql += ` WHERE id = $${idx++} AND site_id = $${idx++} RETURNING *`;
    params.push(issueId, siteId);

    const updatedIssue = await tx.getOne<Issue>(updateSql, params);

    // Insert history update
    await tx.query(`
      INSERT INTO issue_updates (
        issue_id, update_type, description, old_status, new_status, updated_by
      ) VALUES ($1, $2, $3, $4, $5, $6)
    `, [issueId, newStatus, description, oldStatus, newStatus, userId]);

    return updatedIssue;
  });
}

export async function getIssueUpdatesHistory(issueId: string) {
  const sql = `
    SELECT 
      u.*,
      usr.full_name as updater_name
    FROM issue_updates u
    LEFT JOIN users usr ON u.updated_by = usr.id
    WHERE u.issue_id = $1
    ORDER BY u.created_at ASC
  `;
  return getMany<IssueUpdate>(sql, [issueId]);
}

export async function createReinspection(data: {
  issueId: string;
  siteId: string;
  scheduledDate: string;
  completedDate?: string;
  officerId: string;
  observation?: string;
  result?: ReinspectionResult;
  remarks?: string;
}) {
  return transaction(async (tx) => {
    const issue = await tx.getOne<{ id: string }>('SELECT id FROM issues WHERE id = $1 AND site_id = $2', [data.issueId, data.siteId]);
    if (!issue) throw new Error('Issue does not belong to site');
    const sql = `
      INSERT INTO reinspections (
        issue_id, site_id, scheduled_date, completed_date,
        officer_id, observation, result, remarks
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    const reinspection = await tx.getOne<Reinspection>(sql, [
      data.issueId,
      data.siteId,
      data.scheduledDate,
      data.completedDate || null,
      data.officerId,
      data.observation || null,
      data.result || null,
      data.remarks || null,
    ]);

    if (data.result === 'RESOLVED') {
      // Auto update issue status to VERIFIED or CLOSED
      await tx.query(`
        UPDATE issues 
        SET status = 'CLOSED', resolved_date = CURRENT_DATE, resolution_notes = $1, updated_at = NOW()
        WHERE id = $2
      `, [data.remarks || 'Issue verified resolved during re-inspection.', data.issueId]);

      await tx.query(`
        INSERT INTO issue_updates (
          issue_id, update_type, description, old_status, new_status, updated_by
        ) VALUES ($1, 'REINSPECTED', $2, 'REINSPECTION_REQUIRED', 'CLOSED', $3)
      `, [data.issueId, `Re-inspection result: RESOLVED. ${data.remarks || ''}`, data.officerId]);
    } else if (data.result === 'NOT_RESOLVED' || data.result === 'PARTIALLY_RESOLVED') {
      await tx.query(`
        UPDATE issues 
        SET status = 'RECTIFICATION_REQUIRED', updated_at = NOW()
        WHERE id = $1
      `, [data.issueId]);

      await tx.query(`
        INSERT INTO issue_updates (
          issue_id, update_type, description, old_status, new_status, updated_by
        ) VALUES ($1, 'REINSPECTED', $2, 'REINSPECTION_REQUIRED', 'RECTIFICATION_REQUIRED', $3)
      `, [data.issueId, `Re-inspection result: ${data.result}. Further rectification required.`, data.officerId]);
    }

    return reinspection;
  });
}

export async function getReinspectionsBySiteId(siteId: string) {
  const sql = `
    SELECT 
      r.*,
      i.title as issue_title,
      i.issue_code,
      u.full_name as officer_name
    FROM reinspections r
    JOIN issues i ON r.issue_id = i.id
    LEFT JOIN users u ON r.officer_id = u.id
    WHERE r.site_id = $1
    ORDER BY r.created_at DESC
  `;
  return getMany<Reinspection>(sql, [siteId]);
}
