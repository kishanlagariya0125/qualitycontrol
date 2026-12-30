'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { requestSiteAccess, reviewSiteAccessRequest, getSiteHostId, revokeSiteAccess, getSiteHostContact } from '@/lib/queries/site-access';

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character] || character);
}

async function notifyHostOfAccessRequest(siteId: string, requesterEmail: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.PASSWORD_RESET_FROM_EMAIL;
  const host = await getSiteHostContact(siteId);
  if (!apiKey || !from || !host) return;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://qualitycontrol-phi.vercel.app';
  const siteUrl = `${appUrl}/sites/${siteId}`;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [host.email],
      subject: `Site access request: ${host.site_name}`,
      html: `<p>Hello ${escapeHtml(host.full_name)},</p><p><strong>${escapeHtml(requesterEmail)}</strong> requested access to <strong>${escapeHtml(host.site_name)}</strong> (${escapeHtml(host.site_code)}).</p><p>Please open the site in Quality Control and approve or reject the request from the pending requests section.</p><p><a href="${siteUrl}">Open site access requests</a></p>`,
      text: `${requesterEmail} requested access to ${host.site_name} (${host.site_code}). Open ${siteUrl} to approve or reject the request.`,
    }),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Resend rejected access notification: ${response.status}`);
}

export async function requestSiteAccessAction(siteId: string): Promise<{ success?: string; error?: string }> {
  try {
    const user = await requireRole(['ADMIN', 'OFFICER']);
    await requestSiteAccess(siteId, user.id);
    await notifyHostOfAccessRequest(siteId, user.email).catch((error) => {
      console.error('Host access notification error:', error);
    });
    revalidatePath(`/sites/${siteId}`);
    return { success: 'Access request sent to the site host.' };
  } catch (error) {
    console.error('Site access request error:', error);
    return { error: 'The request could not be sent. Please try again.' };
  }
}

export async function revokeSiteAccessAction(siteId: string, email: string) {
  const user = await requireRole(['ADMIN', 'OFFICER']);
  const hostId = user.role === 'ADMIN' ? await getSiteHostId(siteId) : user.id;
  if (hostId) await revokeSiteAccess(siteId, email, hostId);
  revalidatePath(`/sites/${siteId}`);
}

export async function reviewSiteAccessRequestAction(requestId: string, siteId: string, status: 'APPROVED' | 'REJECTED') {
  const user = await requireRole(['ADMIN', 'OFFICER']);
  const hostId = user.role === 'ADMIN' ? await getSiteHostId(siteId) : user.id;
  if (!hostId) return;
  await reviewSiteAccessRequest(requestId, hostId, status);
  revalidatePath(`/sites/${siteId}`);
}
