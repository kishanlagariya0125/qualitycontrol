'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { createQualityTest } from '@/lib/queries/tests';
import { ActionState, TestType, TestResult } from '@/lib/types';
import { createTestSchema } from '@/lib/validations';

export async function createTestAction(siteId: string, visitId: string | undefined, _prevState: ActionState | null, formData: FormData): Promise<ActionState | never> {
  await requireRole(['ADMIN', 'OFFICER']);

  const sampleId = (formData.get('sampleId') as string) || undefined;
  const material = formData.get('material') as string;
  const testType = formData.get('testType') as TestType;
  const sampleDate = (formData.get('sampleDate') as string) || undefined;
  const testDate = (formData.get('testDate') as string) || undefined;
  const referenceValue = (formData.get('referenceValue') as string) || undefined;
  const actualResult = (formData.get('actualResult') as string) || undefined;
  const unit = (formData.get('unit') as string) || undefined;
  const result = (formData.get('result') as TestResult) || 'PENDING';
  const laboratory = (formData.get('laboratory') as string) || undefined;
  const remarks = (formData.get('remarks') as string) || undefined;

  const validation = createTestSchema.safeParse({ visitId, sampleId, material, testType, sampleDate, testDate, referenceValue, actualResult, unit, result, laboratory, remarks });
  if (!validation.success) return { error: validation.error.issues[0].message };

  try {
    await createQualityTest({
      siteId,
      visitId: visitId || undefined,
      sampleId,
      material,
      testType,
      sampleDate,
      testDate,
      referenceValue,
      actualResult,
      unit,
      result,
      laboratory,
      remarks,
    });
  } catch (error) {
    console.error('Create quality test error:', error);
    return { error: 'Failed to record quality test.' };
  }

  revalidatePath(`/sites/${siteId}`);
  if (visitId) revalidatePath(`/sites/${siteId}/visits/${visitId}`);
  revalidatePath(`/sites/${siteId}/tests`);
  return { success: true };
}
