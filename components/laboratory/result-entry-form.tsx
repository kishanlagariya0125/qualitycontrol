'use client';

import { useActionState, useMemo, useState } from 'react';
import { saveLabResultAction } from '@/app/actions/laboratory';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LabCriterion, LabParameter } from '@/lib/types';

type Reading = { id: string; parameterCode: string; rawValue: string; rawUnit: string; valueText: string; valueBoolean?: boolean };

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return 'Not entered';
  if (typeof value === 'number') return Number.isInteger(value) ? String(value) : value.toFixed(4).replace(/0+$/, '').replace(/\.$/, '');
  return String(value);
}

function criterionText(criterion: LabCriterion | undefined): string {
  if (!criterion) return 'No criterion captured';
  const limits = [criterion.minimum !== null && criterion.minimum !== undefined ? String(criterion.minimum) : '', criterion.maximum !== null && criterion.maximum !== undefined ? String(criterion.maximum) : ''].filter(Boolean).join(' – ');
  return [criterion.operator || 'Manual', limits || criterion.expectedText || '', criterion.unit || ''].filter(Boolean).join(' ');
}

function evidenceLabel(criterion: LabCriterion | undefined): string {
  if (!criterion) return 'NO APPLICABLE CRITERION';
  if (criterion.evidenceStatus === 'VPR' || criterion.sourceType === 'PROJECT_SPECIFICATION') return 'VPR — OFFICER-DEFINED PROJECT CRITERION';
  if (criterion.evidenceStatus === 'VSR' || criterion.verified) return 'VSR — VERIFIED STANDARD REQUIREMENT';
  if (criterion.evidenceStatus === 'NV-C') return 'NV-C — NEEDS VERIFICATION; CORROBORATED';
  if (criterion.evidenceStatus === 'TG') return 'TG — TECHNICAL GUIDANCE ONLY';
  return 'NV — NEEDS VERIFICATION';
}

function evidenceClass(criterion: LabCriterion | undefined): string {
  if (criterion?.evidenceStatus === 'VSR' || criterion?.verified) return 'border-emerald-200 bg-emerald-50 text-emerald-800';
  if (criterion?.evidenceStatus === 'VPR' || criterion?.sourceType === 'PROJECT_SPECIFICATION') return 'border-blue-200 bg-blue-50 text-blue-800';
  return 'border-amber-200 bg-amber-50 text-amber-900';
}

export function ResultEntryForm({ requestId, parameters, criteria, formulaKey }: { requestId: string; parameters: LabParameter[]; criteria: LabCriterion[]; formulaKey?: string | null }) {
  const createRows = (replicate: number): Reading[] => parameters.map((parameter) => ({ id: `${replicate}-${parameter.code}`, parameterCode: parameter.code, rawValue: '', rawUnit: parameter.reference_unit || '', valueText: '' }));
  const [rows, setRows] = useState<Reading[]>(createRows(1));
  const [state, action, pending] = useActionState(async (_previous: Awaited<ReturnType<typeof saveLabResultAction>> | null, formData: FormData) => saveLabResultAction(formData), null);
  const criteriaByParameter = useMemo(() => new Map(criteria.map((criterion) => [criterion.parameterCode, criterion])), [criteria]);
  const updateRow = (id: string, patch: Partial<Reading>) => setRows((current) => current.map((row) => row.id === id ? { ...row, ...patch } : row));
  const addReplicate = () => setRows((current) => [...current, ...createRows(Math.floor(current.length / Math.max(parameters.length, 1)) + 1)]);
  const successState = state && 'success' in state && state.success ? state : null;
  const statusLabel = successState ? successState.status.replaceAll('_', ' ') : '';
  const statusExplanation = successState && successState.results.length
    ? String(successState.results[0].reason || (successState.status === 'PASS' ? 'All required measurements satisfy the applicable acceptance criteria.' : 'See the parameter-level evaluation below.'))
    : successState && successState.status === 'PASS'
      ? 'All required measurements satisfy the applicable acceptance criteria.'
      : successState && successState.status === 'NOT_EVALUATED'
        ? 'The readings were saved, but no applicable verified or officer-defined project criterion is available.'
        : '';

  return <form action={action} className="space-y-4">
    <input type="hidden" name="requestId" value={requestId} />
    <input type="hidden" name="readingsJson" value={JSON.stringify(rows)} />
    <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
      If this request already has a saved result, enter the correction reason before saving again. The reason is retained in the audit trail and calculation report.
      <Input name="correctionReason" className="mt-2 bg-white" placeholder="Correction reason (required for an existing result)" />
    </div>
    <div className="rounded-md border border-blue-100 bg-blue-50 p-3 text-xs text-blue-900"><strong>Measurement entry:</strong> raw readings are retained. Compatible units are normalized server-side before calculation{formulaKey ? ` using ${formulaKey}.` : '.'}</div>
    {state?.error && <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{state.error}</div>}
    {successState && <div className={`rounded-md border p-3 text-sm ${successState.status === 'PASS' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : successState.status === 'FAIL' ? 'border-red-200 bg-red-50 text-red-700' : 'border-amber-200 bg-amber-50 text-amber-800'}`}><strong>{statusLabel}</strong><p className="mt-1">{statusExplanation}</p></div>}
    {successState?.calculation && <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700"><strong>Calculation</strong>{'breakdown' in successState.calculation && <p className="mt-1">{successState.calculation.breakdown}</p>}{'value' in successState.calculation && <p className="mt-1 font-semibold">Result: {formatValue(successState.calculation.value)} {successState.calculation.unit}</p>}{'passing' in successState.calculation && <p className="mt-1 font-semibold">Passing percentages: {successState.calculation.passing.map((value) => formatValue(value)).join(', ')}%</p>}</div>}
    {successState?.results.length ? <div className="space-y-2 rounded-md border border-slate-200 p-3"><strong className="text-sm text-slate-800">Evaluation details</strong>{successState.results.map((result, index) => { const criterion = typeof result.criterion === 'object' && result.criterion ? result.criterion as LabCriterion : criteriaByParameter.get(String(result.parameterCode)); return <div key={`${String(result.parameterCode || 'overall')}-${index}`} className="border-t border-slate-100 pt-2 text-xs text-slate-700"><div className="font-semibold">{result.parameterCode ? String(result.parameterCode) : 'Overall'}: {String(result.status || 'REVIEW_REQUIRED').replaceAll('_', ' ')}</div>{'measured' in result && <div>Measured: {formatValue(result.measured)} · Criterion: {criterionText(criterion)}</div>}{result.reason !== undefined && result.reason !== null ? <div className="mt-1">{String(result.reason)}</div> : null}</div>; })}</div> : null}
    {parameters.length === 0 ? <p className="text-sm text-slate-500">This test has no configured parameter schema yet. Its catalogue specification is retained, but readings cannot be evaluated until inputs are configured.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="border-b bg-slate-50"><tr><th className="p-2">Parameter</th><th className="p-2">Measured value</th><th className="p-2">Unit</th><th className="p-2">Criterion and evidence status</th><th className="p-2">Reference</th></tr></thead><tbody className="divide-y">{rows.map((row) => { const parameter = parameters.find((item) => item.code === row.parameterCode); const criterion = criteriaByParameter.get(row.parameterCode); if (!parameter) return null; return <tr key={row.id}><td className="p-2 align-top"><div className="font-semibold">{parameter.name}{parameter.is_required ? ' *' : ''}</div><div className="text-slate-500">{parameter.description || parameter.help_text || '—'}</div></td><td className="p-2 align-top">{parameter.input_type === 'NUMBER' ? <Input type="number" step="any" value={row.rawValue} onChange={(event) => updateRow(row.id, { rawValue: event.target.value })} placeholder="Enter reading" /> : parameter.input_type === 'BOOLEAN' ? <label className="flex items-center gap-2"><input type="checkbox" checked={row.valueBoolean === true} onChange={(event) => updateRow(row.id, { valueBoolean: event.target.checked })} /> Yes / true</label> : parameter.input_type === 'DATE' ? <Input type="date" value={row.valueText} onChange={(event) => updateRow(row.id, { valueText: event.target.value })} /> : <Input value={row.valueText} onChange={(event) => updateRow(row.id, { valueText: event.target.value })} placeholder="Enter observation" />}</td><td className="p-2 align-top">{parameter.accepted_units?.length ? <><select value={row.rawUnit} onChange={(event) => updateRow(row.id, { rawUnit: event.target.value })} className="h-10 w-full rounded-md border border-slate-200 bg-white px-2">{parameter.accepted_units.map((unit) => <option key={unit} value={unit}>{unit}</option>)}</select><div className="mt-1 text-[11px] text-slate-500">Default: {parameter.reference_unit || 'Not set'}</div></> : <Input value={row.rawUnit} onChange={(event) => updateRow(row.id, { rawUnit: event.target.value })} placeholder={parameter.reference_unit || 'Unit'} />}</td><td className="p-2 align-top">{criterion ? <div className="space-y-1"><div className={`rounded border px-2 py-1 font-semibold ${evidenceClass(criterion)}`}>{evidenceLabel(criterion)}</div><div className="font-semibold">{criterionText(criterion)}</div>{criterion.criterionText && <div className="text-slate-600">Catalogue text: {criterion.criterionText}</div>}</div> : <div className="rounded border border-amber-200 bg-amber-50 px-2 py-1 font-semibold text-amber-900">NO APPLICABLE CRITERION</div>}</td><td className="p-2 align-top text-slate-500">{criterion?.sourceReference || 'No supporting reference recorded'}</td></tr>; })}</tbody></table></div>}
    <div className="flex flex-wrap justify-between gap-2"><Button type="button" variant="outline" onClick={addReplicate} disabled={parameters.length === 0}>Add replicate / reading</Button><Button type="submit" disabled={pending}>{pending ? 'Evaluating…' : 'Save and evaluate result'}</Button></div>
  </form>;
}
