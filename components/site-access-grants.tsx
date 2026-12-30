import { revokeSiteAccessAction } from '@/app/actions/site-access';
import { Button } from '@/components/ui/button';

export function SiteAccessGrants({ siteId, grants }: { siteId: string; grants: { email: string }[] }) {
  if (grants.length === 0) return null;
  return <section className="modernize-card p-4 space-y-3">
    <h2 className="font-bold text-[#2A3547]">Authorized officers</h2>
    {grants.map((grant) => <div key={grant.email} className="flex items-center justify-between border-t border-[#EAEFF4] pt-2 text-sm">
      <span className="text-[#5A6A85]">{grant.email}</span>
      <form action={revokeSiteAccessAction.bind(null, siteId, grant.email)}><Button type="submit" size="sm" variant="outline">Remove access</Button></form>
    </div>)}
  </section>;
}
