'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { addLabObservation, createLabSampleAndRequest, reviewLabRequest } from '@/lib/queries/laboratory';

function text(formData: FormData, name: string): string | undefined {
  const value = formData.get(name);
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed || undefined;
}

function numberValue(formData: FormData, name: string): number | undefined {
  const value = text(formData, name);
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export async function createLabTestRequestAction(formData: FormData) {
  const user = await requireRole(['ADMIN', 'OFFICER']);
  const siteId = text(formData, 'siteId');
  const materialDescription = text(formData, 'materialDescription');
  const testDefinitionId = text(formData, 'testDefinitionId');
  if (!siteId || !materialDescription || !testDefinitionId) return { error: 'Site, material description and test are required.' };
  try {
    const result = await createLabSampleAndRequest({
      siteId,
      visitId: text(formData, 'visitId'),
      categoryId: text(formData, 'categoryId'),
      materialTypeId: text(formData, 'materialTypeId'),
      materialDescription,
      gradeOrClass: text(formData, 'gradeOrClass'),
      sourceOrManufacturer: text(formData, 'sourceOrManufacturer'),
      supplier: text(formData, 'supplier'),
      batchLotHeat: text(formData, 'batchLotHeat'),
      samplingLocation: text(formData, 'samplingLocation'),
      chainage: text(formData, 'chainage'),
      laboratory: text(formData, 'laboratory'),
      quantity: numberValue(formData, 'quantity'),
      quantityUnit: text(formData, 'quantityUnit'),
      conditionOnReceipt: text(formData, 'conditionOnReceipt'),
      preparationNotes: text(formData, 'preparationNotes'),
      testDefinitionId,
      dueDate: text(formData, 'dueDate'),
      remarks: text(formData, 'remarks'),
      actorId: user.id,
    });
    revalidatePath('/laboratory');
    revalidatePath(`/sites/${siteId}/tests`);
    return { success: true, requestCode: result.request.request_code, sampleCode: result.sample.sample_code };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Could not create test request.' };
  }
}

export async function addLabObservationAction(formData: FormData) {
  const user = await requireRole(['ADMIN', 'OFFICER']);
  const requestId = text(formData, 'requestId');
  const parameterCode = text(formData, 'parameterCode');
  if (!requestId || !parameterCode) return { error: 'Test request and parameter are required.' };
  try {
    await addLabObservation({
      requestId,
      parameterCode,
      rawValue: text(formData, 'rawValue'),
      rawUnit: text(formData, 'rawUnit'),
      valueText: text(formData, 'valueText'),
      valueBoolean: text(formData, 'valueBoolean') === 'true' ? true : undefined,
      actorId: user.id,
    });
    revalidatePath('/laboratory');
    revalidatePath(`/laboratory/requests/${requestId}`);
    return { success: true };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Could not save observation.' };
  }
}

export async function reviewLabRequestAction(formData: FormData) {
  const user = await requireRole(['ADMIN', 'OFFICER']);
  const requestId = text(formData, 'requestId');
  const action = text(formData, 'action');
  if (!requestId || (action !== 'APPROVED' && action !== 'RETURNED')) return { error: 'A valid review action is required.' };
  if (action === 'APPROVED' && user.role !== 'ADMIN') return { error: 'Only an administrator can approve a test request.' };
  try {
    await reviewLabRequest({ requestId, action, remarks: text(formData, 'remarks'), actorId: user.id });
    revalidatePath('/laboratory');
    revalidatePath(`/laboratory/requests/${requestId}`);
    return { success: true };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Could not save review.' };
  }
}
