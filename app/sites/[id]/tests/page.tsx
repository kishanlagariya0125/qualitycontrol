import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSiteById } from '@/lib/queries/sites';
import { getQualityTestsBySiteId } from '@/lib/queries/tests';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TestResultBadge } from '@/components/status-badge';
import { formatDate, formatTestType, isUuid } from '@/lib/format';
import { ArrowLeft, FileCheck2 } from 'lucide-react';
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

  const tests = await getQualityTestsBySiteId(id);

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
        <CardContent className="p-0">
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
    </div>
  );
}
