'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth';
import { createVisit, updateVisit, updateChecklistItem, createObservation, getVisitById } from '@/lib/queries/visits';
import { createVisitSchema } from '@/lib/validations';
import { ActionState, VisitStatus, ChecklistResult } from '@/lib/types';

export async function createVisitAction(siteId: string, _prevState: ActionState | null, formData: FormData): Promise<ActionState | never> {
  const user = await requireRole(['ADMIN', 'OFFICER']);

  const data = {
    visitDate: formData.get('visitDate') as string,
    visitTime: (formData.get('visitTime') as string) || undefined,
    purpose: (formData.get('purpose') as string) || undefined,
    workStage: (formData.get('workStage') as string) || undefined,
    generalObservation: (formData.get('generalObservation') as string) || undefined,
    qualityObservation: (formData.get('qualityObservation') as string) || undefined,
    recommendations: (formData.get('recommendations') as string) || undefined,
    nextInspectionDate: (formData.get('nextInspectionDate') as string) || undefined,
    status: (formData.get('status') as VisitStatus) || 'DRAFT',
  };

  const validation = createVisitSchema.safeParse(data);
  if (!validation.success) {
    return { error: validation.error.issues[0].message };
  }

  let visitId: string;
  try {
    const created = await createVisit({
      ...data,
      siteId,
      officerId: user.id,
    });
    visitId = created.id;
  } catch (error: unknown) {
    console.error('Create visit error:', error);
    return { error: 'Failed to create site visit record.' };
  }

  revalidatePath(`/sites/${siteId}`);
  revalidatePath(`/sites/${siteId}/visits`);
  redirect(`/sites/${siteId}/visits/${visitId}`);
}

export async function updateVisitAction(siteId: string, visitId: string, _prevState: ActionState | null, formData: FormData): Promise<ActionState | never> {
  await requireRole(['ADMIN', 'OFFICER']);

  const data = {
    visit_date: formData.get('visitDate') as string,
    visit_time: (formData.get('visitTime') as string) || undefined,
    purpose: (formData.get('purpose') as string) || undefined,
    work_stage: (formData.get('workStage') as string) || undefined,
    general_observation: (formData.get('generalObservation') as string) || undefined,
    quality_observation: (formData.get('qualityObservation') as string) || undefined,
    recommendations: (formData.get('recommendations') as string) || undefined,
    next_inspection_date: (formData.get('nextInspectionDate') as string) || undefined,
    status: (formData.get('status') as VisitStatus) || undefined,
  };

  try {
    const visit = await getVisitById(visitId, siteId);
    if (!visit) return { error: 'Visit not found for this site.' };
    await updateVisit(visitId, data);
  } catch (error: unknown) {
    console.error('Update visit error:', error);
    return { error: 'Failed to update visit details.' };
  }

  revalidatePath(`/sites/${siteId}/visits/${visitId}`);
  revalidatePath(`/sites/${siteId}`);
  return { success: true };
}

export async function updateChecklistItemAction(checklistItemId: string, siteId: string, visitId: string, formData: FormData) {
  await requireRole(['ADMIN', 'OFFICER']);

  const result = formData.get('result') as ChecklistResult;
  const remarks = (formData.get('remarks') as string) || undefined;
  const referenceValue = (formData.get('referenceValue') as string) || undefined;
  const observedValue = (formData.get('observedValue') as string) || undefined;

  try {
    const updated = await updateChecklistItem(checklistItemId, siteId, visitId, {
      result,
      remarks,
      reference_value: referenceValue,
      observed_value: observedValue,
    });
    if (!updated) return { error: 'Checklist item not found for this visit.' };
  } catch (error) {
    console.error('Checklist update error:', error);
    return { error: 'Failed to update checklist item.' };
  }

  revalidatePath(`/sites/${siteId}/visits/${visitId}`);
  return { success: true };
}

export async function addObservationAction(siteId: string, visitId: string, _prevState: ActionState | null, formData: FormData): Promise<ActionState | never> {
  await requireRole(['ADMIN', 'OFFICER']);

  const observationType = (formData.get('observationType') as string) || 'GENERAL';
  const observation = formData.get('observation') as string;
  const locationOrChainage = (formData.get('locationOrChainage') as string) || undefined;
  const severity = (formData.get('severity') as string) || undefined;

  if (!observation || observation.trim() === '') {
    return { error: 'Observation text is required' };
  }

  try {
    await createObservation({
      siteId,
      visitId,
      observationType,
      observation,
      locationOrChainage,
      severity,
    });
  } catch (error) {
    console.error('Add observation error:', error);
    return { error: 'Failed to add observation.' };
  }

  revalidatePath(`/sites/${siteId}/visits/${visitId}`);
  revalidatePath(`/sites/${siteId}`);
  return { success: true };
}
