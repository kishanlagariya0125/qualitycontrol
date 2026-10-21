import Link from 'next/link';
import { requireAuth } from '@/lib/auth';
import { getLabRequests, getLabSamples } from '@/lib/queries/laboratory';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FlaskConical, Plus, ClipboardList, PackageCheck } from 'lucide-react';

const statusClass: Record<string, string> = {
  PENDING_TEST: 'bg-amber-50 text-amber-700', PENDING_EVALUATION: 'bg-blue-50 text-blue-700', PASS: 'bg-emerald-50 text-emerald-700',
  FAIL: 'bg-red-50 text-red-700', REVIEW_REQUIRED: 'bg-orange-50 text-orange-700', NOT_EVALUATED: 'bg-amber-50 text-amber-800', APPROVED: 'bg-green-100 text-green-800',
};

export default async function LaboratoryPage() {
  await requireAuth();
  const [requests, samples] = await Promise.all([getLabRequests(), getLabSamples()]);
  const pending = requests.filter((request) => ['PENDING_TEST', 'PENDING_EVALUATION', 'REVIEW_REQUIRED', 'NOT_EVALUATED'].includes(request.status)).length;
  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-xl font-bold text-slate-900">Material Testing Laboratory</h1><p className="text-sm text-slate-500">Site → visit → sample → test request register</p></div><div className="flex gap-2"><Button asChild variant="outline"><Link href="/laboratory/tests">Test library</Link></Button><Button asChild><Link href="/laboratory/new"><Plus className="mr-2 h-4 w-4" />New sample / test</Link></Button></div></div>
    <div className="grid gap-3 md:grid-cols-3"><Card><CardContent className="flex items-center gap-3 p-4"><PackageCheck className="h-8 w-8 text-blue-600" /><div><p className="text-xs text-slate-500">Samples registered</p><p className="text-2xl font-bold">{samples.length}</p></div></CardContent></Card><Card><CardContent className="flex items-center gap-3 p-4"><ClipboardList className="h-8 w-8 text-emerald-600" /><div><p className="text-xs text-slate-500">Test requests</p><p className="text-2xl font-bold">{requests.length}</p></div></CardContent></Card><Card><CardContent className="flex items-center gap-3 p-4"><FlaskConical className="h-8 w-8 text-amber-600" /><div><p className="text-xs text-slate-500">Needs action</p><p className="text-2xl font-bold">{pending}</p></div></CardContent></Card></div>
    <Card><CardHeader><CardTitle className="text-sm">Recent test requests</CardTitle></CardHeader><CardContent className="overflow-x-auto p-0"><table className="w-full text-left text-xs"><thead className="border-b bg-slate-50"><tr><th className="p-3">Request</th><th className="p-3">Site / visit</th><th className="p-3">Sample</th><th className="p-3">Test</th><th className="p-3">Status</th><th className="p-3">Evidence</th></tr></thead><tbody className="divide-y">{requests.map((request) => <tr key={request.id}><td className="p-3 font-mono"><Link className="text-blue-700 hover:underline" href={`/laboratory/requests/${request.id}`}>{request.request_code}</Link></td><td className="p-3">{request.site_code} {request.visit_number ? `· Visit #${request.visit_number}` : ''}</td><td className="p-3">{request.sample_code}<br /><span className="text-slate-500">{request.material_description}</span></td><td className="p-3 font-semibold">{request.test_name}</td><td className="p-3"><span className={`rounded-full px-2 py-1 font-semibold ${statusClass[request.status] || 'bg-slate-100 text-slate-700'}`}>{request.status.replaceAll('_', ' ')}</span></td><td className="p-3 font-semibold">{request.evidence_status || 'CUSTOM / UNCLASSIFIED'}</td></tr>)}{requests.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-slate-500">No laboratory requests yet.</td></tr>}</tbody></table></CardContent></Card>
  </div>;
}
