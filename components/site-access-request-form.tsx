import { requestSiteAccessAction } from '@/app/actions/site-access';
import { Button } from '@/components/ui/button';

export function SiteAccessRequestForm({ siteId }: { siteId: string }) {
  return (
    <form action={requestSiteAccessAction.bind(null, siteId)}>
      <Button type="submit" className="bg-[#5D87FF] text-white">Request access from host</Button>
    </form>
  );
}
