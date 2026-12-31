'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAuth, requireRole } from '@/lib/auth';
import { getOne } from '@/lib/db';
import {
  createOfficerRoleRequest,
  getAdminContacts,
  reviewOfficerRoleRequest,
} from '@/lib/queries/site-access';

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character] || character);
}

async function notifyAdmins(requesterName: string, requesterEmail: string, requestId: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.PASSWORD_RESET_FROM_EMAIL;
  if (!apiKey || !from) return;
  const admins = await getAdminContacts();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://qualitycontrol-phi.vercel.app';
  const reviewUrl = `${appUrl}/dashboard?roleRequest=${requestId}`;

  await Promise.all(admins.map(async (admin) => {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [admin.email],
        subject: 'Officer role request - Quality Control System',
        html: `<p>Hello ${escapeHtml(admin.full_name)},</p><p><strong>${escapeHtml(requesterName)}</strong> (${escapeHtml(requesterEmail)}) requested the <strong>OFFICER</strong> role.</p><p><a href="${reviewUrl}">Review this request in the website</a></p>`,
        text: `${requesterName} (${requesterEmail}) requested the OFFICER role. Review it here: ${reviewUrl}`,
      }),
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(`Resend rejected role notification: ${response.status}`);
  }));
}

export async function requestOfficerRoleAction(): Promise<void> {
  const user = await requireAuth();
  if (user.role !== 'VIEWER') { redirect('/dashboard'); return; }
  const profile = await getOne<{ profile_completed_at: string | null }>('SELECT profile_completed_at FROM users WHERE id = $1', [user.id]);
  if (!profile?.profile_completed_at) { redirect('/complete-profile'); return; }
  const result = await createOfficerRoleRequest(user.id);
  if (result.cooldown || !result.request) { redirect('/dashboard'); return; }
  try {
    await notifyAdmins(user.fullName, user.email, result.request.id);
  } catch (error) {
    console.error('Officer role notification error:', error);
  }
  revalidatePath('/dashboard');
  revalidatePath('/settings');
  redirect('/dashboard');
}

export async function reviewOfficerRoleRequestAction(requestId: string, status: 'APPROVED' | 'REJECTED') {
  await requireRole(['ADMIN']);
  await reviewOfficerRoleRequest(requestId, (await requireAuth()).id, status);
  revalidatePath('/dashboard');
  revalidatePath('/settings');
}
