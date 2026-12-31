import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAuth } from '@/lib/auth';
import { getSitesForSubdivision, getSubdivisionById } from '@/lib/queries/site-access';

export default async function SubdivisionPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAuth();
  const { id } = await params;
  const subdivision = await getSubdivisionById(id, user.id, user.role);
  if (!subdivision) notFound();
  const sites = await getSitesForSubdivision(id);
  return <div className="space-y-6"><div className="modernize-card p-6"><Link href="/dashboard" className="text-sm text-[#5D87FF]">← Dashboard</Link><h1 className="mt-2 text-2xl font-extrabold text-[#2A3547]">{subdivision.name}</h1><p className="text-sm text-[#5A6A85]">Deputy: {subdivision.deputy_name} · {subdivision.deputy_mobile}</p><p className="text-sm text-[#5A6A85]">{sites.length} site(s)</p></div><div className="grid gap-3">{sites.map((site) => <Link key={site.id} href={`/sites/${site.id}`} className="modernize-card p-4 hover:border-[#5D87FF]"><strong className="text-[#2A3547]">{site.site_name}</strong><p className="text-sm text-[#5A6A85]">{site.site_code} · SO: {site.so_name || '—'} · {site.so_mobile || '—'}</p></Link>)}</div></div>;
}
