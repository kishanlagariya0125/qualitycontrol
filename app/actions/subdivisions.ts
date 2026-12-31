'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth';
import { createSubdivision } from '@/lib/queries/site-access';

export async function createSubdivisionAction(formData: FormData): Promise<void> {
  const user = await requireRole(['ADMIN', 'OFFICER']);
  const name = String(formData.get('name') || '').trim();
  const deputyName = String(formData.get('deputyName') || '').trim();
  const deputyMobile = String(formData.get('deputyMobile') || '').trim();
  if (!name || !deputyName || !/^\d{10}$/.test(deputyMobile)) {
    redirect('/subdivisions/new?error=Enter a name and a valid 10-digit deputy mobile number.');
  }
  try {
    await createSubdivision({ name, deputyName, deputyMobile, createdBy: user.id });
  } catch (error: unknown) {
    if ((error as { code?: string }).code === '23505') redirect('/subdivisions/new?error=You already have a sub-division with this name.');
    throw error;
  }
  revalidatePath('/dashboard');
  revalidatePath('/subdivisions');
  redirect('/dashboard');
}
