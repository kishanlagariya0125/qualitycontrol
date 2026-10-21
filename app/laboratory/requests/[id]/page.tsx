import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAuth } from '@/lib/auth';
import { getLabCriteriaSnapshot, getLabObservations, getLabParameters, getLabRequestById } from '@/lib/queries/laboratory';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CriteriaOverrideForm } from '@/components/laboratory/criteria-override-form';
import { ResultEntryForm } from '@/components/laboratory/result-entry-form';
import { ArrowLeft, ShieldAlert } from 'lucide-react';

export default async function LaboratoryRequestPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAuth();
  const { id } = await params;
  const request = await getLabRequestById(id);
  if (!request) notFound();

  const [parameters, observations, criteria] = await Promise.all([
    getLabParameters(id),
    getLabObservations(id),
    getLabCriteriaSnapshot(id),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="icon">
          <Link href="/laboratory"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold text-slate-900">{request.request_code}</h1>
          <p className="text-sm text-slate-500">{request.site_code} · {request.sample_code} · {request.test_name}</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader><CardTitle className="text-sm">Test request and sample</CardTitle></CardHeader>
          <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
            <div><span className="text-slate-500">Material</span><p className="font-semibold">{request.material_description}</p></div>
            <div><span className="text-slate-500">Status</span><p className="font-semibold">{request.status.replaceAll('_', ' ')}</p></div>
            <div><span className="text-slate-500">Laboratory</span><p>{request.laboratory || 'Not recorded'}</p></div>
            <div><span className="text-slate-500">Definition status</span><p className="text-amber-700">{request.verification_status?.replaceAll('_', ' ')}</p></div>
            <div><span className="text-slate-500">Catalogue evidence</span><p className={request.evidence_status === 'VSR' || request.evidence_status === 'VPR' ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-700'}>{request.evidence_status || 'Custom / not classified'}</p></div>
            <div className="sm:col-span-2">
              <span className="text-slate-500">Method / criteria</span>
              <p className="mt-1">{request.evidence_status === 'NV' || request.evidence_status === 'NV-C' || request.evidence_status === 'TG' ? 'This catalogue criterion is not an official verified limit. Measurements can be saved, but the result remains NOT EVALUATED until an applicable project criterion is confirmed.' : request.evidence_status === 'VPR' ? 'This request uses an officer-defined project criterion captured in its immutable criteria snapshot.' : 'The test definition and applicable criterion are available for evaluation.'}</p>
            </div>
          </CardContent>
        </Card>
        <div className="space-y-3">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <ShieldAlert className="mb-2 h-5 w-5" />
            Results are evaluated directly by the authorized QC officer. Unverified, technical-guidance, or missing criteria remain NOT EVALUATED and cannot auto-pass or auto-fail.
          </div>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-sm">Measurements and result revisions</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <CriteriaOverrideForm requestId={id} parameters={parameters} criteria={criteria} />
          <ResultEntryForm requestId={id} parameters={parameters} criteria={criteria} formulaKey={request.formula_key} />
          <div className="mobile-scroll-x">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50"><tr><th className="p-3">Parameter</th><th className="p-3">Raw value</th><th className="p-3">Unit</th><th className="p-3">Revision</th><th className="p-3">Recorded</th></tr></thead>
              <tbody className="divide-y">
                {observations.map((observation) => <tr key={observation.id}><td className="p-3 font-semibold">{observation.parameter_code}</td><td className="p-3">{observation.raw_value || observation.value_text || '—'}</td><td className="p-3">{observation.raw_unit || '—'}</td><td className="p-3">{observation.revision_no}</td><td className="p-3 text-slate-500">{observation.created_at}</td></tr>)}
                {observations.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-slate-500">No observations recorded.</td></tr>}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
