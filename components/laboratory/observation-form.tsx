'use client';

import { useActionState } from 'react';
import { addLabObservationAction } from '@/app/actions/laboratory';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Parameter { id: string; code: string; name: string; input_type: string; reference_unit: string | null; description: string | null; }

export function ObservationForm({ requestId, parameters }: { requestId: string; parameters: Parameter[] }) {
  const [state, action, pending] = useActionState(async (_previous: Awaited<ReturnType<typeof addLabObservationAction>> | null, formData: FormData) => addLabObservationAction(formData), null);
  return <form action={action} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
    {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
    {state?.success && <p className="text-sm text-emerald-700">Observation saved. The request is pending technical evaluation.</p>}
    <input type="hidden" name="requestId" value={requestId} />
    <div className="grid gap-3 md:grid-cols-3"><div className="space-y-1"><Label htmlFor="parameterCode">Parameter</Label><select id="parameterCode" name="parameterCode" required className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"><option value="">Select parameter</option>{parameters.map((parameter) => <option key={parameter.id} value={parameter.code}>{parameter.name}</option>)}</select></div><div className="space-y-1"><Label htmlFor="rawValue">Measured value</Label><Input id="rawValue" name="rawValue" placeholder="Keep the entered value as recorded" /></div><div className="space-y-1"><Label htmlFor="rawUnit">Unit</Label><Input id="rawUnit" name="rawUnit" placeholder="e.g. kg, kN, %" /></div></div>
    <div className="flex justify-end"><Button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save observation revision'}</Button></div>
  </form>;
}
