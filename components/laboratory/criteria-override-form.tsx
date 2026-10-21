'use client';

import { useActionState } from 'react';
import { createCriteriaOverrideAction } from '@/app/actions/laboratory';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LabCriterion, LabParameter } from '@/lib/types';

export function CriteriaOverrideForm({ requestId, parameters, criteria }: { requestId: string; parameters: LabParameter[]; criteria: LabCriterion[] }) {
  const [state, action, pending] = useActionState(async (_previous: Awaited<ReturnType<typeof createCriteriaOverrideAction>> | null, formData: FormData) => createCriteriaOverrideAction(formData), null);

  return (
    <form action={action} className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
      <input type="hidden" name="requestId" value={requestId} />
      <div className="text-xs text-amber-900">This creates a versioned officer-defined project criterion for this request. The original catalogue criterion remains visible and unchanged.</div>
      <div className="space-y-1 rounded border border-amber-200 bg-white/70 p-2 text-xs"><div className="font-semibold text-slate-800">Original catalogue criterion</div>{criteria.length ? criteria.map((criterion) => <div key={criterion.parameterCode} className="flex flex-wrap gap-x-2"><span className="font-medium">{criterion.name}:</span><span>{criterion.criterionText || [criterion.operator, criterion.minimum, criterion.maximum, criterion.expectedText].filter((value) => value !== null && value !== undefined && value !== '').join(' ') || 'No numeric limit captured'}</span><span className="font-semibold text-amber-800">[{criterion.evidenceStatus || 'UNCLASSIFIED'}]</span></div>) : <div className="text-slate-500">No criterion was captured in the request snapshot.</div>}</div>
      <div className="grid gap-2 md:grid-cols-2">
        <div className="space-y-1"><Label htmlFor="parameterCode">Parameter</Label><select id="parameterCode" name="parameterCode" required className="h-10 w-full rounded-md border border-slate-200 bg-white px-2">{parameters.map((parameter) => <option key={parameter.code} value={parameter.code}>{parameter.name}</option>)}</select></div>
        <div className="space-y-1"><Label htmlFor="operator">Rule</Label><select id="operator" name="operator" className="h-10 w-full rounded-md border border-slate-200 bg-white px-2"><option value="MIN">Minimum</option><option value="MAX">Maximum</option><option value="BETWEEN">Between</option><option value="EQUALS">Equals</option><option value="TEXT_EQUALS">Text equals</option></select></div>
        <Input name="minimum" type="number" step="any" placeholder="Minimum" />
        <Input name="maximum" type="number" step="any" placeholder="Maximum" />
        <Input name="expectedText" placeholder="Expected text for qualitative rule" />
        <Input name="unit" placeholder="Unit" />
        <Input name="sourceReference" required placeholder="Approved project drawing/specification reference *" />
        <Input name="reason" required className="md:col-span-2" placeholder="Reason for project-specific override *" />
      </div>
      <label className="flex items-start gap-2 text-xs text-amber-950"><input type="checkbox" name="confirmProjectCriterion" value="true" required className="mt-0.5" /> <span>I confirm this is the applicable project criterion and is supported by the reference above. It is not being labelled as an official IS limit.</span></label>
      {state?.error && <p className="text-xs text-red-700">{state.error}</p>}
      {state?.success && <p className="text-xs text-emerald-700">Override saved in this request&apos;s criteria snapshot and included in the next evaluation.</p>}
      <div className="flex justify-end"><Button type="submit" disabled={pending}>{pending ? 'Saving...' : 'Edit acceptance criteria'}</Button></div>
    </form>
  );
}
