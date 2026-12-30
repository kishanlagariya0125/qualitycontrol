import { reviewSiteAccessRequestAction } from '@/app/actions/site-access';
import { Button } from '@/components/ui/button';

type RequestRow = { id: string; requester_name?: string; requester_email: string; created_at: string };

export function SiteAccessRequests({ siteId, requests }: { siteId: string; requests: RequestRow[] }) {
  if (requests.length === 0) return null;
  return (
    <section className="modernize-card p-4 space-y-3">
      <h2 className="font-bold text-[#2A3547]">Pending access requests</h2>
      {requests.map((request) => (
        <div key={request.id} className="flex flex-col gap-2 border-t border-[#EAEFF4] pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-[#5A6A85]"><strong className="text-[#2A3547]">{request.requester_name || request.requester_email}</strong><br />{request.requester_email}</div>
          <div className="flex gap-2">
            <form action={reviewSiteAccessRequestAction.bind(null, request.id, siteId, 'APPROVED')}><Button type="submit" size="sm">Approve</Button></form>
            <form action={reviewSiteAccessRequestAction.bind(null, request.id, siteId, 'REJECTED')}><Button type="submit" size="sm" variant="outline">Reject</Button></form>
          </div>
        </div>
      ))}
    </section>
  );
}
