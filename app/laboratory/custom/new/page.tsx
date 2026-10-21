import Link from 'next/link';
import { requireRole } from '@/lib/auth';
import { getLabCatalogue } from '@/lib/queries/laboratory';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CustomTestBuilder } from '@/components/laboratory/custom-test-builder';

export default async function NewCustomTestPage() {
  await requireRole(['ADMIN', 'OFFICER']);
  const { categories, materialTypes } = await getLabCatalogue();
  return <div className="mx-auto max-w-5xl space-y-5"><div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center"><div><h1 className="text-xl font-bold text-slate-900">Other / Create Custom Test</h1><p className="text-sm text-slate-500">Create a reusable project-specific test template</p></div><Button asChild variant="outline"><Link href="/laboratory/tests">Back to test library</Link></Button></div><Card><CardHeader><CardTitle className="text-base">Custom test definition</CardTitle></CardHeader><CardContent><CustomTestBuilder categories={categories} materialTypes={materialTypes} /></CardContent></Card></div>;
}
