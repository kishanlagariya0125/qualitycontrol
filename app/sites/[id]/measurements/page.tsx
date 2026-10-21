import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSiteById } from '@/lib/queries/sites';
import { compareMeasurementsAcrossVisits } from '@/lib/queries/measurements';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Ruler } from 'lucide-react';
import { isUuid, formatDate } from '@/lib/format';
import { requireAuth } from '@/lib/auth';

interface SiteMeasurementsPageProps {
  params: Promise<{ id: string }>;
}

export default async function SiteMeasurementsPage({ params }: SiteMeasurementsPageProps) {
  await requireAuth();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const site = await getSiteById(id);
  if (!site) notFound();

  const measurements = await compareMeasurementsAcrossVisits(id);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="icon" className="h-8 w-8 text-slate-700">
          <Link href={`/sites/${id}`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Measurements Log & Visit Comparison</h1>
          <p className="text-xs text-slate-500">{site.site_name} ({site.site_code})</p>
        </div>
      </div>

      <Card className="border-slate-200 bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Ruler className="h-4 w-4 text-blue-600" /> Measurement Comparison Matrix
          </CardTitle>
        </CardHeader>
        <CardContent className="mobile-scroll-x p-0">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b font-semibold text-slate-700">
              <tr>
                <th className="p-3">Visit #</th>
                <th className="p-3">Date</th>
                <th className="p-3">Parameter</th>
                <th className="p-3">Location / Chainage</th>
                <th className="p-3">Reference Value</th>
                <th className="p-3">Observed Value</th>
                <th className="p-3">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {measurements.map((m, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="p-3 font-mono font-bold text-blue-800">Visit #{m.visit_number}</td>
                  <td className="p-3 text-slate-600">{formatDate(m.visit_date)}</td>
                  <td className="p-3 font-semibold text-slate-900">{m.parameter}</td>
                  <td className="p-3 text-slate-600">{m.location_or_chainage || '—'}</td>
                  <td className="p-3">{m.reference_value !== null ? `${m.reference_value} ${m.unit}` : '—'}</td>
                  <td className="p-3 font-bold text-slate-900">{m.observed_value !== null ? `${m.observed_value} ${m.unit}` : '—'}</td>
                  <td className="p-3 text-slate-500">{m.remarks || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
