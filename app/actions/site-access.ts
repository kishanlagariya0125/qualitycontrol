'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { requestSiteAccess, reviewSiteAccessRequest, getSiteHostId, revokeSiteAccess } from '@/lib/queries/site-access';

export async function requestSiteAccessAction(siteId: string) {
  const user = await requireRole(['ADMIN', 'OFFICER']);
  await requestSiteAccess(siteId, user.id);
  revalidatePath(`/sites/${siteId}`);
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
