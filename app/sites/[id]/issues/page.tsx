import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSiteById } from '@/lib/queries/sites';
import { getIssuesBySiteId, getIssueUpdatesHistory } from '@/lib/queries/issues';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { IssueSeverityBadge, IssueStatusBadge } from '@/components/status-badge';
import { formatDate, isUuid } from '@/lib/format';
import { ArrowLeft } from 'lucide-react';
import { requireAuth } from '@/lib/auth';

interface SiteIssuesPageProps {
  params: Promise<{ id: string }>;
}

export default async function SiteIssuesPage({ params }: SiteIssuesPageProps) {
  await requireAuth();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const site = await getSiteById(id);
  if (!site) notFound();

  const issues = await getIssuesBySiteId(id);
  const issueCards = await Promise.all(issues.map(async (iss) => ({ issue: iss, updates: await getIssueUpdatesHistory(iss.id) })));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="icon" className="h-8 w-8 text-slate-700">
          <Link href={`/sites/${id}`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Quality Issues & Defect Records</h1>
          <p className="text-xs text-slate-500">{site.site_name} ({site.site_code})</p>
        </div>
      </div>

      <div className="space-y-4">
        {issues.length === 0 ? (
          <Card className="p-8 text-center text-xs text-slate-500">No defect issues logged for this site.</Card>
        ) : (
          issueCards.map(({ issue: iss, updates }) => {

            return (
              <Card key={iss.id} className="border-slate-200 bg-white">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-800 text-xs">{iss.issue_code}</span>
                      <IssueSeverityBadge severity={iss.severity} />
                      <IssueStatusBadge status={iss.status} />
                    </div>
                    <span className="text-xs text-slate-400">Reported: {formatDate(iss.reported_date)}</span>
                  </div>
                  <CardTitle className="text-base font-bold text-slate-900 mt-1">{iss.title}</CardTitle>
                </CardHeader>

                <CardContent className="space-y-3 text-xs">
                  <p className="text-slate-700 leading-relaxed">{iss.description}</p>

                  {iss.recommended_action && (
                    <div className="bg-amber-50 text-amber-950 p-2.5 rounded border border-amber-200">
                      <strong>Directive:</strong> {iss.recommended_action}
                    </div>
                  )}

                  {iss.resolution_notes && (
                    <div className="bg-emerald-50 text-emerald-950 p-2.5 rounded border border-emerald-200">
                      <strong>Resolution Notes:</strong> {iss.resolution_notes}
                    </div>
                  )}

                  {/* Issue History Timeline */}
                  <div className="pt-2 border-t border-slate-100">
                    <div className="font-semibold text-slate-900 mb-2">Issue History & Rectification Timeline</div>
                    <div className="space-y-2 pl-2 border-l-2 border-slate-200">
                      {updates.map((u) => (
                        <div key={u.id} className="text-[11px] text-slate-600">
                          <span className="font-bold text-slate-800">{formatDate(u.created_at)}:</span> {u.description}
                          {u.updater_name && <span className="text-slate-400"> ({u.updater_name})</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
