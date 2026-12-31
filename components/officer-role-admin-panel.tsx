import { reviewOfficerRoleRequestAction } from '@/app/actions/role-requests';
import { Button } from '@/components/ui/button';

type RoleRequest = { id: string; email: string; full_name: string; first_name: string | null; middle_name: string | null; last_name: string | null; hrpn_number: string | null; phone: string | null; office_name: string | null; requested_at: string };

export function OfficerRoleAdminPanel({ requests }: { requests: RoleRequest[] }) {
  if (requests.length === 0) return null;
  return <section className="modernize-card p-4 space-y-3">
    <h2 className="font-bold text-[#2A3547]">Pending officer role requests</h2>
    {requests.map((request) => <div key={request.id} className="flex flex-col gap-2 border-t border-[#EAEFF4] pt-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-sm text-[#5A6A85]"><strong className="text-[#2A3547]">{request.full_name}</strong><br />{request.email}<br />HRPN: {request.hrpn_number || 'Not provided'} · Mobile: {request.phone || 'Not provided'}<br />Office: {request.office_name || 'Not provided'}</div>
      <div className="flex gap-2">
        <form action={reviewOfficerRoleRequestAction.bind(null, request.id, 'APPROVED')}><Button type="submit" size="sm">Approve officer</Button></form>
        <form action={reviewOfficerRoleRequestAction.bind(null, request.id, 'REJECTED')}><Button type="submit" size="sm" variant="outline">Reject</Button></form>
      </div>
    </div>)}
  </section>;
}
