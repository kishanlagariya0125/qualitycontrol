'use server';

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { addLabObservation, configureLabDefinition, createCriteriaOverride, createCustomTestDefinition, createLabSampleAndRequest, saveLabResult } from '@/lib/queries/laboratory';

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

function jsonValue<T>(formData: FormData, name: string, fallback: T): T {
  const value = text(formData, name);
  if (!value) return fallback;
  try { return JSON.parse(value) as T; } catch { throw new Error(`Invalid ${name}.`); }
}

export async function createLabTestRequestAction(formData: FormData) {
  const user = await requireRole(['ADMIN', 'OFFICER']);
  const siteId = text(formData, 'siteId');
  const materialDescription = text(formData, 'materialDescription');
  const testDefinitionId = text(formData, 'testDefinitionId');
  const testDefinitionIds = jsonValue<string[]>(formData, 'testDefinitionIdsJson', testDefinitionId ? [testDefinitionId] : []);
  const methodCodes = jsonValue<Record<string, string>>(formData, 'methodCodesJson', {});
  if (!siteId || !materialDescription || !testDefinitionIds.length) return { error: 'Site, material description and at least one test are required.' };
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
      testDefinitionId: testDefinitionIds[0],
      testDefinitionIds,
      methodCodes,
      methodCode: text(formData, 'methodCode'),
      dueDate: text(formData, 'dueDate'),
      remarks: text(formData, 'remarks'),
      actorId: user.id,
    });
    revalidatePath('/laboratory');
    revalidatePath(`/sites/${siteId}/tests`);
    if (text(formData, 'visitId')) revalidatePath(`/sites/${siteId}/visits/${text(formData, 'visitId')}`);
    return { success: true, requestCode: result.request.request_code, requestCount: result.requests.length, sampleCode: result.sample.sample_code };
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

export async function saveLabResultAction(formData: FormData) {
  const user = await requireRole(['ADMIN', 'OFFICER']);
  const requestId = text(formData, 'requestId');
  if (!requestId) return { error: 'Test request is required.' };
  try {
    const result = await saveLabResult({
      requestId,
      readings: jsonValue(formData, 'readingsJson', []),
      correctionReason: text(formData, 'correctionReason') || undefined,
      actorId: user.id,
    });
    revalidatePath('/laboratory');
    revalidatePath(`/laboratory/requests/${requestId}`);
    return { success: true, ...result };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Could not evaluate test result.' };
  }
}

export async function createCustomTestAction(formData: FormData) {
  const user = await requireRole(['ADMIN', 'OFFICER']);
  const name = text(formData, 'name');
  const categoryId = text(formData, 'categoryId');
  const scope = text(formData, 'scope') as 'LABORATORY' | 'FIELD' | 'INSPECTION' | undefined;
  if (!name || !categoryId || !scope) return { error: 'Name, material category and test type are required.' };
  if (!['LABORATORY', 'FIELD', 'INSPECTION'].includes(scope)) return { error: 'Invalid custom test type.' };
  try {
    const result = await createCustomTestDefinition({
      name,
      categoryId,
      materialTypeId: text(formData, 'materialTypeId'),
      description: text(formData, 'description'),
      purpose: text(formData, 'purpose'),
      scope,
      method: text(formData, 'method'),
      reference: text(formData, 'reference'),
      parameters: jsonValue(formData, 'parametersJson', []),
      criteria: jsonValue(formData, 'criteriaJson', []),
      actorId: user.id,
    });
    revalidatePath('/laboratory');
    revalidatePath('/laboratory/tests');
    return { success: true, definitionId: result.definition.id };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Could not create custom test.' };
  }
}

export async function createCriteriaOverrideAction(formData: FormData) {
  const user = await requireRole(['ADMIN', 'OFFICER']);
  const requestId = text(formData, 'requestId');
  const parameterCode = text(formData, 'parameterCode');
  const reason = text(formData, 'reason');
  const sourceReference = text(formData, 'sourceReference');
  const confirmProjectCriterion = text(formData, 'confirmProjectCriterion') === 'true';
  if (!requestId || !parameterCode || !reason || !sourceReference) return { error: 'Request, parameter, reason and supporting project reference are required.' };
  if (!confirmProjectCriterion) return { error: 'Confirm that this is an applicable officer-defined project criterion.' };
  try {
    await createCriteriaOverride({
      requestId,
      parameterCode,
      criterion: {
        operator: text(formData, 'operator'),
        minimum: numberValue(formData, 'minimum'),
        maximum: numberValue(formData, 'maximum'),
        expectedText: text(formData, 'expectedText'),
        unit: text(formData, 'unit'),
      },
      reason,
      sourceReference,
      confirmProjectCriterion,
      actorId: user.id,
    });
    revalidatePath(`/laboratory/requests/${requestId}`);
    return { success: true };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Could not save criteria override.' };
  }
}

export async function configureLabDefinitionAction(formData: FormData) {
  const user = await requireRole(['ADMIN', 'OFFICER']);
  const definitionId = text(formData, 'definitionId');
  if (!definitionId) return { error: 'Test definition is required.' };
  try {
    const result = await configureLabDefinition({
      definitionId,
      methodReference: text(formData, 'methodReference'),
      standardNumber: text(formData, 'standardNumber'),
      standardPart: text(formData, 'standardPart'),
      editionYear: numberValue(formData, 'editionYear'),
      clause: text(formData, 'clause'),
      sourceUrl: text(formData, 'sourceUrl'),
      sourceNotes: text(formData, 'sourceNotes'),
      criteria: jsonValue(formData, 'criteriaJson', []),
      actorId: user.id,
    });
    revalidatePath('/laboratory');
    revalidatePath('/laboratory/tests');
    return { success: true, verificationStatus: result.verificationStatus };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Could not save technical configuration.' };
  }
}
