'use client';

import { useActionState } from 'react';
import { reviewLabRequestAction } from '@/app/actions/laboratory';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function ReviewForm({ requestId }: { requestId: string }) {
  const [state, action, pending] = useActionState(async (_previous: Awaited<ReturnType<typeof reviewLabRequestAction>> | null, formData: FormData) => reviewLabRequestAction(formData), null);
  return <form action={action} className="space-y-2 rounded-lg border border-slate-200 bg-white p-3"><input type="hidden" name="requestId" value={requestId} /><Input name="remarks" placeholder="Review remarks" />{state?.error && <p className="text-xs text-red-700">{state.error}</p>}{state?.success && <p className="text-xs text-emerald-700">Review saved.</p>}<div className="flex gap-2"><Button name="action" value="RETURNED" type="submit" variant="outline" disabled={pending}>Return for review</Button><Button name="action" value="APPROVED" type="submit" disabled={pending}>Approve request</Button></div></form>;
}
