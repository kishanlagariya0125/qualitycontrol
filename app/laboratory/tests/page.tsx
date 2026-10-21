import Link from 'next/link';
import { requireAuth } from '@/lib/auth';
import { getLabCatalogue } from '@/lib/queries/laboratory';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Plus, ShieldAlert } from 'lucide-react';

export default async function LaboratoryTestLibraryPage() {
  await requireAuth();
  const { definitions } = await getLabCatalogue();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="icon"><Link href="/laboratory"><ArrowLeft className="h-4 w-4" /></Link></Button>
          <div><h1 className="text-xl font-bold text-slate-900">Test library</h1><p className="text-sm text-slate-500">Versioned, configurable test definitions</p></div>
        </div>
        <Button asChild><Link href="/laboratory/custom/new"><Plus className="mr-2 h-4 w-4" />Other / Create Custom Test</Link></Button>
      </div>
      <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><ShieldAlert className="mr-2 inline h-4 w-4" />Definitions remain Needs Verification until the verified method, edition, clause and acceptance criteria are entered.</div>
      <Card>
        <CardHeader><CardTitle className="text-sm">Available definitions ({definitions.length})</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead className="border-b bg-slate-50"><tr><th className="p-3">Test</th><th className="p-3">Material family</th><th className="p-3">Scope</th><th className="p-3">Formula</th><th className="p-3">Catalogue evidence</th><th className="p-3">Version</th><th className="p-3">Status</th><th className="p-3">Method / reference</th></tr></thead>
            <tbody className="divide-y">
              {definitions.map((definition) => <tr key={definition.id}>
                <td className="p-3"><div className="font-semibold text-slate-900">{definition.name}</div><div className="font-mono text-slate-500">{definition.code}</div></td>
                <td className="p-3">{definition.material_family?.replaceAll('_', ' ')}</td>
                <td className="p-3">{definition.test_scope || 'LABORATORY'}</td>
                <td className="p-3">{definition.formula_key || 'Manual / configurable'}</td>
                <td className="p-3"><div className={definition.evidence_status === 'VSR' || definition.evidence_status === 'VPR' ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-700'}>{definition.catalogue_id ? `${definition.catalogue_id} · ${definition.evidence_status || 'UNCLASSIFIED'}` : 'Project/custom'}</div><div className="text-slate-500">{definition.catalogue_parameter_count ? `${definition.catalogue_parameter_count} parameter slots` : 'Criteria configured separately'}</div></td>
                <td className="p-3">v{definition.version_no}</td>
                <td className="p-3 text-amber-700">{definition.verification_status.replaceAll('_', ' ')}</td>
                <td className="p-3 text-slate-500">{definition.method_reference || definition.source_url || 'Needs verification'} <Link href={`/laboratory/tests/${definition.id}`} className="ml-2 font-semibold text-blue-700 hover:underline">Configure</Link></td>
              </tr>)}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
