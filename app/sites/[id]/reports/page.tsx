import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSiteById } from '@/lib/queries/sites';
import { getReportsBySiteId } from '@/lib/queries/reports';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatDate, isUuid } from '@/lib/format';
import { ArrowLeft, FileDown, FileText } from 'lucide-react';
import { requireAuth } from '@/lib/auth';

interface SiteReportsPageProps {
  params: Promise<{ id: string }>;
}

export default async function SiteReportsPage({ params }: SiteReportsPageProps) {
  await requireAuth();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const site = await getSiteById(id);
  if (!site) notFound();

  const reports = await getReportsBySiteId(id);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="icon" className="h-8 w-8 text-slate-700">
          <Link href={`/sites/${id}`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Generated Inspection Reports</h1>
          <p className="text-xs text-slate-500">{site.site_name} ({site.site_code})</p>
        </div>
      </div>

      <div className="space-y-3">
        {reports.length === 0 ? (
          <Card className="p-8 text-center text-xs text-slate-500">No inspection reports generated yet for this site.</Card>
        ) : (
          reports.map((r) => (
            <Card key={r.id} className="flex flex-col items-start justify-between gap-3 border-slate-200 bg-white p-4 text-xs sm:flex-row sm:items-center">
              <div className="min-w-0 space-y-1">
                <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <FileText className="h-4 w-4 text-blue-700" /> {r.title}
                </div>
                <div className="text-slate-500">Generated on {formatDate(r.generated_at)} by {r.generator_name || 'QC Officer'}</div>
                {r.description && <div className="text-slate-600 mt-1">{r.description}</div>}
              </div>
              <Button asChild size="sm" variant="outline" className="text-xs">
                <a href={r.file_url || '#'} target="_blank" rel="noreferrer">
                  <FileDown className="h-4 w-4 mr-1 text-blue-700" /> PDF Report
                </a>
              </Button>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
