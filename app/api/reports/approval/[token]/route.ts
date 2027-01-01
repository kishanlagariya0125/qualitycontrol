import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getOne, query } from '@/lib/db';

function page(title: string, body: string) {
  return new NextResponse(`<!doctype html><html><body style="font-family:Arial;max-width:680px;margin:40px auto;padding:20px"><h2>${title}</h2>${body}</body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
function hash(token: string) { return crypto.createHash('sha256').update(token).digest('hex'); }
async function load(token: string) {
  return getOne<{ id: string; report_id: string; approver_user_id: string | null; approver_name: string; approver_role: string; status: string; token_expires_at: string }>(
    'SELECT id, report_id, approver_user_id, approver_name, approver_role, status, token_expires_at FROM report_approvals WHERE token_hash = $1', [hash(token)]
  );
}
async function validate(token: string) {
  if (!token || !/^[a-f0-9]{64}$/i.test(token)) return { error: page('Invalid approval link', '<p>This link is not valid.</p>') };
  const approval = await load(token);
  if (!approval) return { error: page('Approval link not found', '<p>The approval link cannot be found.</p>') };
  if (approval.status !== 'PENDING') return { error: page('Approval already processed', `<p>This report is already ${approval.status.toLowerCase()}.</p>`) };
  if (new Date(approval.token_expires_at).getTime() <= Date.now()) { await query("UPDATE report_approvals SET status = 'EXPIRED' WHERE id = $1", [approval.id]); return { error: page('Approval link expired', '<p>Please ask the report creator to generate a new approval request.</p>') }; }
  return { approval };
}

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const result = await validate(token);
  if (result.error) return result.error;
  const approval = result.approval!;
  if (approval.approver_user_id) {
    const signature = await getOne<{ signature_data: string }>('SELECT signature_data FROM officer_signatures WHERE user_id = $1', [approval.approver_user_id]);
    if (signature?.signature_data) {
      await query("UPDATE report_approvals SET status = 'APPROVED', approved_at = NOW() WHERE id = $1 AND status = 'PENDING'", [approval.id]);
      await query("UPDATE reports SET signature_status = 'APPROVED' WHERE id = $1", [approval.report_id]);
      return page('Report approved', '<p>Your saved signature was found. The Quality Control report is now approved and signed.</p>');
    }
  }
  return page('Signature required for approval', `<p>Report verifier: <strong>${approval.approver_name}</strong> (${approval.approver_role})</p><p>Upload your signature once. It will be saved for future approvals.</p><form method="post" enctype="multipart/form-data"><input type="hidden" name="token" value="${token}"/><input type="file" name="signature" accept="image/png,image/jpeg" required/><br/><br/><button type="submit">Save signature and approve report</button></form>`);
}

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const result = await validate(token);
  if (result.error) return result.error;
  const approval = result.approval!;
  const file = (await request.formData()).get('signature');
  if (!(file instanceof File) || file.size === 0 || !['image/png', 'image/jpeg'].includes(file.type) || file.size > 1024 * 1024) return page('Invalid signature', '<p>Upload a PNG or JPG signature smaller than 1 MB.</p>');
  const data = `data:${file.type};base64,${Buffer.from(await file.arrayBuffer()).toString('base64')}`;
  if (approval.approver_user_id) await query(`INSERT INTO officer_signatures (user_id, signature_data) VALUES ($1,$2) ON CONFLICT (user_id) DO UPDATE SET signature_data = EXCLUDED.signature_data, updated_at = NOW()`, [approval.approver_user_id, data]);
  await query("UPDATE report_approvals SET status = 'APPROVED', approved_at = NOW() WHERE id = $1 AND status = 'PENDING'", [approval.id]);
  await query("UPDATE reports SET signature_status = 'APPROVED' WHERE id = $1", [approval.report_id]);
  return page('Report approved', '<p>Your signature was saved and the Quality Control report is now approved.</p>');
}
