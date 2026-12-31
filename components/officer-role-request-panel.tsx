import { requestOfficerRoleAction } from '@/app/actions/role-requests';
import { Button } from '@/components/ui/button';

export function OfficerRoleRequestPanel({ status }: { status: string | null }) {
  if (status === 'PENDING') {
    return <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-800">Your officer role request is pending administrator approval.</div>;
  }
  if (status === 'REJECTED') {
    return <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">Your previous request was rejected. You may request again after the 24-hour cooldown.</div>;
  }
  return <form action={requestOfficerRoleAction} className="rounded-xl border border-blue-200 bg-blue-50 p-4 space-y-3">
    <div><p className="font-bold text-[#2A3547]">Need officer access?</p><p className="text-sm text-[#5A6A85]">Request the OFFICER role from the system administrators.</p></div>
    <Button type="submit" className="bg-[#5D87FF] text-white">Request Officer Role</Button>
  </form>;
}
