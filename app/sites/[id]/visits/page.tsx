import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSiteById } from '@/lib/queries/sites';
import { getVisitsBySiteId } from '@/lib/queries/visits';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { VisitStatusBadge } from '@/components/status-badge';
import { formatDate, isUuid } from '@/lib/format';
import { ArrowLeft, PlusCircle } from 'lucide-react';
import { requireAuth } from '@/lib/auth';

interface SiteVisitsPageProps {
  params: Promise<{ id: string }>;
}

export default async function SiteVisitsPage({ params }: SiteVisitsPageProps) {
  await requireAuth();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const site = await getSiteById(id);
  if (!site) notFound();

  const visits = await getVisitsBySiteId(id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="icon" className="h-8 w-8 text-slate-700">
            <Link href={`/sites/${id}`}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Site Visits Log</h1>
            <p className="text-xs text-slate-500">{site.site_name} ({site.site_code})</p>
          </div>
        </div>
        <Button asChild className="bg-blue-700 hover:bg-blue-800 text-white text-xs">
          <Link href={`/sites/${id}/visits/new`}>
            <PlusCircle className="h-4 w-4 mr-1" /> Record New Visit
          </Link>
        </Button>
      </div>

      <div className="space-y-3">
        {visits.map((v) => (
          <Card key={v.id} className="border-slate-200 bg-white hover:border-blue-300 transition-colors">
            <CardContent className="p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                    Visit #{v.visit_number}
                  </span>
                  <span className="font-semibold text-slate-900">{formatDate(v.visit_date)}</span>
                  <VisitStatusBadge status={v.status} />
                </div>
                <div className="font-medium text-slate-800">{v.purpose || 'Routine Site Inspection'}</div>
                <div className="text-slate-500">Stage: {v.work_stage || 'N/A'} • Officer: {v.officer_name || 'QC Officer'}</div>
              </div>
              <Button asChild size="sm" variant="outline" className="text-xs shrink-0">
                <Link href={`/sites/${id}/visits/${v.id}`}>View Visit Details</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
