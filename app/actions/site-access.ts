'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { requestSiteAccess, reviewSiteAccessRequest, getSiteHostId, revokeSiteAccess } from '@/lib/queries/site-access';

export async function requestSiteAccessAction(siteId: string): Promise<{ success?: string; error?: string }> {
  try {
    const user = await requireRole(['ADMIN', 'OFFICER']);
    await requestSiteAccess(siteId, user.id);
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
