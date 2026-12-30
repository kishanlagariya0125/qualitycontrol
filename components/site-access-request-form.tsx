'use client';

import { useState, useTransition } from 'react';
import { requestSiteAccessAction } from '@/app/actions/site-access';
import { Button } from '@/components/ui/button';

export function SiteAccessRequestForm({ siteId, initialStatus }: { siteId: string; initialStatus: string | null }) {
  const [status, setStatus] = useState(initialStatus);
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();

  function submit() {
    setMessage('');
    startTransition(async () => {
      const result = await requestSiteAccessAction(siteId);
      if (result.error) setMessage(result.error);
      if (result.success) {
        setStatus('PENDING');
        setMessage(result.success);
      }
    });
  }

  if (status === 'PENDING') {
    return <p className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm font-semibold text-amber-800">Access request is pending host approval.</p>;
  }

  return <div className="space-y-2">
    <Button type="button" onClick={submit} disabled={isPending} className="bg-[#5D87FF] text-white">
      {isPending ? 'Sending request...' : 'Request access from host'}
    </Button>
    {message && <p className="text-sm text-red-600">{message}</p>}
  </div>;
}
