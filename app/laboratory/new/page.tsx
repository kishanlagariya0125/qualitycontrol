import Link from 'next/link';
import { requireRole } from '@/lib/auth';
import { getLabCatalogue, getLabSites, getLabVisits } from '@/lib/queries/laboratory';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { NewTestRequestForm } from '@/components/laboratory/new-test-request-form';

export default async function NewLaboratoryRequestPage() {
  await requireRole(['ADMIN', 'OFFICER']);
  const [catalogue, sites, visits] = await Promise.all([getLabCatalogue(), getLabSites(), getLabVisits()]);
  return <div className="mx-auto max-w-4xl space-y-5"><div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center"><div><h1 className="text-xl font-bold text-slate-900">New sample and test request</h1><p className="text-sm text-slate-500">Guided material testing intake</p></div><Button asChild variant="outline"><Link href="/laboratory">Back to laboratory</Link></Button></div><Card><CardHeader><CardTitle className="text-base">Sample / request details</CardTitle></CardHeader><CardContent><NewTestRequestForm sites={sites} visits={visits} categories={catalogue.categories} materialTypes={catalogue.materialTypes} definitions={catalogue.definitions} /></CardContent></Card></div>;
}
