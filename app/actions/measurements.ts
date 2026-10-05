'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { createMeasurement } from '@/lib/queries/measurements';
import { ActionState } from '@/lib/types';

export async function createMeasurementAction(siteId: string, visitId: string | undefined, _prevState: ActionState | null, formData: FormData): Promise<ActionState | never> {
  await requireRole(['ADMIN', 'OFFICER']);

  const parameter = formData.get('parameter') as string;
  const locationOrChainage = (formData.get('locationOrChainage') as string) || undefined;
  const referenceValue = formData.get('referenceValue') ? parseFloat(formData.get('referenceValue') as string) : undefined;
  const observedValue = formData.get('observedValue') ? parseFloat(formData.get('observedValue') as string) : undefined;
  const unit = formData.get('unit') as string;
  const remarks = (formData.get('remarks') as string) || undefined;

  if (!parameter?.trim() || !unit?.trim() || (referenceValue !== undefined && Number.isNaN(referenceValue)) || (observedValue !== undefined && Number.isNaN(observedValue))) {
    return { error: 'Valid parameter, unit, and numeric values are required' };
  }

  try {
    await createMeasurement({
      siteId,
      visitId: visitId || undefined,
      parameter,
      locationOrChainage,
      referenceValue,
      observedValue,
      unit,
      remarks,
    });
  } catch (error) {
    console.error('Create measurement error:', error);
    return { error: 'Failed to record measurement.' };
  }

  revalidatePath(`/sites/${siteId}`);
  if (visitId) revalidatePath(`/sites/${siteId}/visits/${visitId}`);
  revalidatePath(`/sites/${siteId}/measurements`);
  return { success: true };
}
