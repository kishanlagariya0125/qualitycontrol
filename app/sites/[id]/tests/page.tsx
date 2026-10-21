import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSiteById } from '@/lib/queries/sites';
import { getQualityTestsBySiteId } from '@/lib/queries/tests';
import { getLabRequests } from '@/lib/queries/laboratory';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TestResultBadge } from '@/components/status-badge';
import { formatDate, formatTestType, isUuid } from '@/lib/format';
import { ArrowLeft, FileCheck2, FlaskConical, Plus } from 'lucide-react';
import { requireAuth } from '@/lib/auth';

interface SiteTestsPageProps {
  params: Promise<{ id: string }>;
}

export default async function SiteTestsPage({ params }: SiteTestsPageProps) {
  await requireAuth();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const site = await getSiteById(id);
  if (!site) notFound();

  const [tests, labRequests] = await Promise.all([getQualityTestsBySiteId(id), getLabRequests(id)]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="icon" className="h-8 w-8 text-slate-700">
          <Link href={`/sites/${id}`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Quality Tests Record</h1>
          <p className="text-xs text-slate-500">{site.site_name} ({site.site_code})</p>
        </div>
      </div>

      <Card className="border-slate-200 bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-emerald-600" /> Laboratory & Field Quality Tests
          </CardTitle>
        </CardHeader>
        <CardContent className="mobile-scroll-x p-0">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b font-semibold text-slate-700">
              <tr>
                <th className="p-3">Sample ID</th>
                <th className="p-3">Material</th>
                <th className="p-3">Test Type</th>
                <th className="p-3">Test Date</th>
                <th className="p-3">Reference Value</th>
                <th className="p-3">Actual Result</th>
                <th className="p-3">Result</th>
                <th className="p-3">Laboratory</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {tests.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="p-3 font-mono text-slate-700">{t.sample_id || '—'}</td>
                  <td className="p-3 font-bold text-slate-900">{t.material}</td>
                  <td className="p-3">{formatTestType(t.test_type)}</td>
                  <td className="p-3">{formatDate(t.test_date)}</td>
                  <td className="p-3 text-slate-600">{t.reference_value || '—'}</td>
                  <td className="p-3 font-semibold text-slate-900">{t.actual_result || '—'}</td>
                  <td className="p-3"><TestResultBadge result={t.result} /></td>
                  <td className="p-3 text-slate-500">{t.laboratory || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card className="border-blue-100 bg-white">
        <CardHeader className="flex-row items-center justify-between pb-3">
          <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2"><FlaskConical className="h-4 w-4 text-blue-600" /> Material testing requests</CardTitle>
          <Button asChild size="sm"><Link href={`/laboratory/new`}><Plus className="mr-1 h-3.5 w-3.5" /> New request</Link></Button>
        </CardHeader>
        <CardContent className="mobile-scroll-x p-0">
          <table className="w-full text-xs text-left"><thead className="bg-slate-50 border-b font-semibold text-slate-700"><tr><th className="p-3">Request</th><th className="p-3">Sample / material</th><th className="p-3">Test</th><th className="p-3">Status</th><th className="p-3">Evidence</th></tr></thead><tbody className="divide-y">
            {labRequests.map((request) => <tr key={request.id}><td className="p-3 font-mono"><Link className="text-blue-700 hover:underline" href={`/laboratory/requests/${request.id}`}>{request.request_code}</Link></td><td className="p-3">{request.sample_code}<br /><span className="text-slate-500">{request.material_description}</span></td><td className="p-3 font-semibold">{request.test_name}</td><td className="p-3">{request.status.replaceAll('_', ' ')}</td><td className="p-3 font-semibold">{request.evidence_status || 'CUSTOM / UNCLASSIFIED'}</td></tr>)}
            {labRequests.length === 0 && <tr><td colSpan={5} className="p-5 text-center text-slate-500">No new laboratory requests for this site.</td></tr>}
          </tbody></table>
        </CardContent>
      </Card>
    </div>
  );
}
