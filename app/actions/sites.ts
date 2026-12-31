'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth';
import { createSite, updateSite, deleteSite } from '@/lib/queries/sites';
import { createSiteSchema, updateSiteSchema } from '@/lib/validations';
import { ActionState, StructureType, SiteStatus } from '@/lib/types';
import { getErrorCode } from '@/lib/format';
import { grantSiteEmails } from '@/lib/queries/site-access';

export async function createSiteAction(_prevState: ActionState | null, formData: FormData): Promise<ActionState | never> {
  const user = await requireRole(['ADMIN', 'OFFICER']);

  const data = {
    siteCode: formData.get('siteCode') as string,
    siteName: formData.get('siteName') as string,
    structureType: formData.get('structureType') as StructureType,
    description: (formData.get('description') as string) || undefined,
    village: (formData.get('village') as string) || undefined,
    taluka: (formData.get('taluka') as string) || undefined,
    district: (formData.get('district') as string) || undefined,
    state: (formData.get('state') as string) || undefined,
    pincode: (formData.get('pincode') as string) || undefined,
    latitude: formData.get('latitude') ? parseFloat(formData.get('latitude') as string) : null,
    longitude: formData.get('longitude') ? parseFloat(formData.get('longitude') as string) : null,
    address: (formData.get('address') as string) || undefined,
    locationSource: (formData.get('locationSource') as 'MANUAL' | 'SEARCH' | 'CURRENT_LOCATION') || 'MANUAL',
    gpsAccuracyM: formData.get('gpsAccuracyM') ? parseFloat(formData.get('gpsAccuracyM') as string) : null,
    locationConfirmed: formData.get('locationConfirmed') === 'true',
    status: (formData.get('status') as SiteStatus) || 'ACTIVE',
    subdivisionId: String(formData.get('subdivisionId') || ''),
    soName: String(formData.get('soName') || '').trim(),
    soMobile: String(formData.get('soMobile') || '').trim(),
    authorizedEmails: (formData.get('authorizedEmails') as string || '').split(/[\n,;]+/).map((email) => email.trim().toLowerCase()).filter(Boolean),
  };

  const validation = createSiteSchema.safeParse(data);
  if (!validation.success) {
    return { error: validation.error.issues[0].message };
  }

  let siteId: string;
  try {
    const created = await createSite({
      ...data,
      userId: user.id,
      subdivisionId: data.subdivisionId,
      soName: data.soName,
      soMobile: data.soMobile,
    });
    if (!created) return { error: 'Failed to create site record' };
    siteId = created.id;
    await grantSiteEmails(siteId, data.authorizedEmails, user.id);
  } catch (error: unknown) {
    console.error('Create site error:', error);
    if (getErrorCode(error) === '23505') {
      return { error: 'Site Code already exists. Please use a unique Site Code.' };
    }
    return { error: 'Failed to create site. Please check input data.' };
  }

  revalidatePath('/sites');
  redirect(`/sites/${siteId}`);
}

export async function updateSiteAction(siteId: string, _prevState: ActionState | null, formData: FormData): Promise<ActionState | never> {
  await requireRole(['ADMIN', 'OFFICER']);

  const data = {
    siteName: formData.get('siteName') as string,
    structureType: formData.get('structureType') as StructureType,
    description: (formData.get('description') as string) || undefined,
    village: (formData.get('village') as string) || undefined,
    taluka: (formData.get('taluka') as string) || undefined,
    district: (formData.get('district') as string) || undefined,
    state: (formData.get('state') as string) || undefined,
    pincode: (formData.get('pincode') as string) || undefined,
    latitude: formData.get('latitude') ? parseFloat(formData.get('latitude') as string) : undefined,
    longitude: formData.get('longitude') ? parseFloat(formData.get('longitude') as string) : undefined,
    address: (formData.get('address') as string) || undefined,
    locationSource: (formData.get('locationSource') as 'MANUAL' | 'SEARCH' | 'CURRENT_LOCATION') || undefined,
    gpsAccuracyM: formData.get('gpsAccuracyM') ? parseFloat(formData.get('gpsAccuracyM') as string) : undefined,
    locationConfirmed: formData.get('locationConfirmed') === 'true',
    status: (formData.get('status') as SiteStatus) || undefined,
  };

  const validation = updateSiteSchema.safeParse(data);
  if (!validation.success) return { error: validation.error.issues[0].message };

  try {
    await updateSite(siteId, {
      site_name: data.siteName,
      structure_type: data.structureType,
      description: data.description,
      village: data.village,
      taluka: data.taluka,
      district: data.district,
      state: data.state,
      pincode: data.pincode,
      latitude: data.latitude,
      longitude: data.longitude,
      address: data.address,
      location_source: data.locationSource,
      gps_accuracy_m: data.gpsAccuracyM,
      status: data.status,
    });
  } catch (error: unknown) {
    console.error('Update site error:', error);
    return { error: 'Failed to update site.' };
  }

  revalidatePath(`/sites/${siteId}`);
  revalidatePath('/sites');
  redirect(`/sites/${siteId}`);
}

export async function deleteSiteAction(siteId: string) {
  await requireRole(['ADMIN']);
  await deleteSite(siteId);
  revalidatePath('/sites');
  redirect('/sites');
}
