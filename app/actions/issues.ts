'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { createIssue, updateIssueStatus, createReinspection } from '@/lib/queries/issues';
import { ActionState, IssueStatus, IssueSeverity, ReinspectionResult } from '@/lib/types';
import { createIssueSchema, createReinspectionSchema, updateIssueStatusSchema } from '@/lib/validations';

export async function createIssueAction(siteId: string, visitId: string | undefined, _prevState: ActionState | null, formData: FormData): Promise<ActionState | never> {
  const user = await requireRole(['ADMIN', 'OFFICER']);

  const title = formData.get('title') as string;
  const description = (formData.get('description') as string) || undefined;
  const category = (formData.get('category') as string) || undefined;
  const severity = (formData.get('severity') as IssueSeverity) || 'MEDIUM';
  const locationOrChainage = (formData.get('locationOrChainage') as string) || undefined;
  const recommendedAction = (formData.get('recommendedAction') as string) || undefined;
  const targetDate = (formData.get('targetDate') as string) || undefined;

  const validation = createIssueSchema.safeParse({ visitId, title, description, category, severity, locationOrChainage, recommendedAction, targetDate });
  if (!validation.success) return { error: validation.error.issues[0].message };

  try {
    await createIssue({
      siteId,
      visitId: visitId || undefined,
      title,
      description,
      category,
      severity,
      locationOrChainage,
      recommendedAction,
      targetDate,
      userId: user.id,
    });
  } catch (error) {
    console.error('Create issue error:', error);
    return { error: 'Failed to create issue record.' };
  }

  revalidatePath(`/sites/${siteId}`);
  if (visitId) revalidatePath(`/sites/${siteId}/visits/${visitId}`);
  revalidatePath(`/sites/${siteId}/issues`);
  return { success: true };
}

export async function updateIssueStatusAction(issueId: string, siteId: string, _prevState: ActionState | null, formData: FormData): Promise<ActionState | never> {
  const user = await requireRole(['ADMIN', 'OFFICER']);

  const status = formData.get('status') as IssueStatus;
  const description = formData.get('description') as string;
  const resolutionNotes = (formData.get('resolutionNotes') as string) || undefined;

  const validation = updateIssueStatusSchema.safeParse({ status, description, resolutionNotes });
  if (!validation.success) return { error: validation.error.issues[0].message };

  try {
    await updateIssueStatus(issueId, siteId, status, description, user.id, resolutionNotes);
  } catch (error) {
    console.error('Update issue status error:', error);
    return { error: 'Failed to update issue status.' };
  }

  revalidatePath(`/sites/${siteId}/issues`);
  revalidatePath(`/sites/${siteId}`);
  return { success: true };
}

export async function createReinspectionAction(issueId: string, siteId: string, _prevState: ActionState | null, formData: FormData): Promise<ActionState | never> {
  const user = await requireRole(['ADMIN', 'OFFICER']);

  const scheduledDate = formData.get('scheduledDate') as string;
  const completedDate = (formData.get('completedDate') as string) || undefined;
  const observation = (formData.get('observation') as string) || undefined;
  const result = (formData.get('result') as ReinspectionResult) || undefined;
  const remarks = (formData.get('remarks') as string) || undefined;

  const validation = createReinspectionSchema.safeParse({ issueId, scheduledDate, completedDate, observation, result, remarks });
  if (!validation.success) return { error: validation.error.issues[0].message };

  try {
    await createReinspection({
      issueId,
      siteId,
      scheduledDate,
      completedDate,
      officerId: user.id,
      observation,
      result,
      remarks,
    });
  } catch (error) {
    console.error('Create reinspection error:', error);
    return { error: 'Failed to record re-inspection.' };
  }

  revalidatePath(`/sites/${siteId}/issues`);
  revalidatePath(`/sites/${siteId}`);
  return { success: true };
}
