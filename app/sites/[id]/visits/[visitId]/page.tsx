import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getVisitById, getVisitChecklist, getVisitObservations } from '@/lib/queries/visits';
import { getMeasurementsBySiteId } from '@/lib/queries/measurements';
import { getQualityTestsBySiteId } from '@/lib/queries/tests';
import { getPhotos } from '@/lib/queries/photos';
import { getIssuesBySiteId } from '@/lib/queries/issues';
import { getLabCatalogue, getLabReportRequests, getLabRequests } from '@/lib/queries/laboratory';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { VisitStatusBadge, ChecklistResultBadge, TestResultBadge, IssueSeverityBadge, IssueStatusBadge } from '@/components/status-badge';
import { formatDate, formatStructureType } from '@/lib/format';
import { isUuid } from '@/lib/format';
import {
  CheckSquare,
  FileCheck2,
  Camera,
  AlertTriangle,
  ArrowLeft,
  Ruler,
} from 'lucide-react';
import { ActionModals } from './action-modals';
import { requireAuth } from '@/lib/auth';

interface VisitDetailPageProps {
  params: Promise<{ id: string; visitId: string }>;
}

export default async function VisitDetailPage({ params }: VisitDetailPageProps) {
  await requireAuth();
  const { id: siteId, visitId } = await params;
  if (!isUuid(siteId) || !isUuid(visitId)) notFound();

  const visit = await getVisitById(visitId, siteId);
  if (!visit) notFound();

  const checklist = await getVisitChecklist(visitId);
  const observations = await getVisitObservations(visitId);

  const allMeasurements = await getMeasurementsBySiteId(siteId);
  const visitMeasurements = allMeasurements.filter((m) => m.visit_id === visitId);

  const allTests = await getQualityTestsBySiteId(siteId);
  const visitTests = allTests.filter((t) => t.visit_id === visitId);

  const allPhotos = await getPhotos({ siteId, visitId, limit: 50 });
  const visitPhotos = allPhotos.filter((p) => p.visit_id === visitId);

  const allIssues = await getIssuesBySiteId(siteId);
  const visitIssues = allIssues.filter((i) => i.visit_id === visitId);
  const [labCatalogue, labRequests, labReportRequests] = await Promise.all([
    getLabCatalogue(),
    getLabRequests(siteId, 100, visitId),
    getLabReportRequests(visitId),
  ]);

  return (
    <div className="space-y-6">
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-3">
          <Button asChild variant="outline" size="icon" className="h-8 w-8 text-slate-700">
            <Link href={`/sites/${siteId}`}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded border border-blue-200">
                Visit #{visit.visit_number}
              </span>
              <VisitStatusBadge status={visit.status} />
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 mt-1">
              {visit.site_name}
            </h1>
            <p className="text-xs text-slate-500">
              {formatStructureType(visit.structure_type || '')} • Date: {formatDate(visit.visit_date)}
            </p>
          </div>
        </div>

        {/* Action Controls & Modal Triggers */}
        <ActionModals
          siteId={siteId}
          visitId={visitId}
          visit={visit}
          checklist={checklist}
          observations={observations}
          measurements={visitMeasurements}
          tests={visitTests}
          issues={visitIssues}
          labReportRequests={labReportRequests}
          labCatalogue={labCatalogue}
        />
      </div>

      {/* Visit Information Overview Card */}
      <Card className="border-slate-200 bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold text-slate-900">Visit Information</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-slate-500 block">Inspection Date:</span>
            <strong className="text-slate-900">{formatDate(visit.visit_date)} {visit.visit_time || ''}</strong>
          </div>
          <div>
            <span className="text-slate-500 block">Inspecting Officer:</span>
            <strong className="text-slate-900">{visit.officer_name || 'QC Officer'}</strong>
          </div>
          <div>
            <span className="text-slate-500 block">Work Stage:</span>
            <strong className="text-slate-900">{visit.work_stage || '—'}</strong>
          </div>
          <div>
            <span className="text-slate-500 block">Next Scheduled Visit:</span>
            <strong className="text-slate-900">{formatDate(visit.next_inspection_date)}</strong>
          </div>
        </CardContent>
      </Card>

      {/* Observations */}
      <Card className="border-slate-200 bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold text-slate-900">Recorded Field Observations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          {visit.general_observation && (
            <div className="p-3 bg-slate-50 rounded border border-slate-200">
              <strong className="text-slate-900 block mb-1">General Observations:</strong>
              <p className="text-slate-700 leading-relaxed">{visit.general_observation}</p>
            </div>
          )}
          {visit.quality_observation && (
            <div className="p-3 bg-blue-50/60 rounded border border-blue-100">
              <strong className="text-blue-950 block mb-1">Quality & Concrete Observations:</strong>
              <p className="text-blue-900 leading-relaxed">{visit.quality_observation}</p>
            </div>
          )}
          {visit.recommendations && (
            <div className="p-3 bg-amber-50/60 rounded border border-amber-200">
              <strong className="text-amber-950 block mb-1">Officer Recommendations:</strong>
              <p className="text-amber-900 leading-relaxed">{visit.recommendations}</p>
            </div>
          )}
          {observations.length > 0 && (
            <div className="space-y-2 pt-2">
              <strong className="text-slate-900 block">Additional Notes:</strong>
              {observations.map((obs) => (
                <div key={obs.id} className="p-2 border rounded text-xs bg-slate-50">
                  <span className="font-semibold text-blue-800">[{obs.observation_type}]</span> {obs.observation}
                  {obs.location_or_chainage && <span className="text-slate-500 ml-2">({obs.location_or_chainage})</span>}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Structure Specific Inspection Checklist */}
      <Card className="border-slate-200 bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold text-slate-900 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-blue-700" /> Structure Quality Checklist ({formatStructureType(visit.structure_type || '')})
            </span>
          </CardTitle>
          <CardDescription className="text-xs">
            Database-driven checklist evaluation tailored to structure type
          </CardDescription>
        </CardHeader>
        <CardContent className="mobile-scroll-x p-0">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b font-semibold text-slate-700">
              <tr>
                <th className="p-3">Item Description</th>
                <th className="p-3">Evaluation Result</th>
                <th className="p-3">Reference Value</th>
                <th className="p-3">Observed Value</th>
                <th className="p-3">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {checklist.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-slate-500">No checklist items generated.</td>
                </tr>
              ) : (
                checklist.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="p-3 font-semibold text-slate-900">{c.item_name}</td>
                    <td className="p-3"><ChecklistResultBadge result={c.result} /></td>
                    <td className="p-3 text-slate-600">{c.reference_value || '—'}</td>
                    <td className="p-3 font-medium text-slate-800">{c.observed_value || '—'}</td>
                    <td className="p-3 text-slate-500">{c.remarks || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Measurements, Tests, Photos & Issues Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Measurements */}
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Ruler className="h-4 w-4 text-blue-600" /> Visit Measurements ({visitMeasurements.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="mobile-scroll-x p-0">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b font-semibold text-slate-700">
                <tr>
                  <th className="p-2.5">Parameter</th>
                  <th className="p-2.5">Reference</th>
                  <th className="p-2.5">Observed</th>
                  <th className="p-2.5">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {visitMeasurements.length === 0 ? (
                  <tr><td colSpan={4} className="p-4 text-center text-slate-500">No measurements logged in this visit.</td></tr>
                ) : (
                  visitMeasurements.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50">
                      <td className="p-2.5 font-semibold text-slate-900">{m.parameter}</td>
                      <td className="p-2.5">{m.reference_value !== null ? `${m.reference_value} ${m.unit}` : '—'}</td>
                      <td className="p-2.5 font-bold text-slate-900">{m.observed_value !== null ? `${m.observed_value} ${m.unit}` : '—'}</td>
                      <td className="p-2.5 text-slate-500">{m.remarks || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        {/* Quality Tests */}
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-emerald-600" /> Quality Tests ({visitTests.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="mobile-scroll-x p-0">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b font-semibold text-slate-700">
                <tr>
                  <th className="p-2.5">Material</th>
                  <th className="p-2.5">Test Type</th>
                  <th className="p-2.5">Result</th>
                  <th className="p-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {visitTests.length === 0 ? (
                  <tr><td colSpan={4} className="p-4 text-center text-slate-500">No quality tests logged in this visit.</td></tr>
                ) : (
                  visitTests.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="p-2.5 font-semibold text-slate-900">{t.material}</td>
                      <td className="p-2.5">{t.test_type}</td>
                      <td className="p-2.5">{t.actual_result || '—'}</td>
                      <td className="p-2.5"><TestResultBadge result={t.result} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>

      {/* Laboratory test requests */}
      <Card className="border-blue-100 bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-blue-600" /> Laboratory test requests ({labRequests.length})
          </CardTitle>
          <CardDescription className="text-xs">Requests created for this visit can be opened here to enter readings and perform the evaluation.</CardDescription>
        </CardHeader>
        <CardContent className="mobile-scroll-x p-0">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b font-semibold text-slate-700">
              <tr><th className="p-3">Request</th><th className="p-3">Sample / material</th><th className="p-3">Test</th><th className="p-3">Status</th><th className="p-3">Action</th></tr>
            </thead>
            <tbody className="divide-y">
              {labRequests.map((request) => (
                <tr key={request.id} className="hover:bg-slate-50">
                  <td className="p-3 font-mono"><Link className="text-blue-700 hover:underline" href={`/laboratory/requests/${request.id}`}>{request.request_code}</Link></td>
                  <td className="p-3">{request.sample_code}<br /><span className="text-slate-500">{request.material_description}</span></td>
                  <td className="p-3 font-semibold">{request.test_name}</td>
                  <td className="p-3">{request.status.replaceAll('_', ' ')}</td>
                  <td className="p-3"><Link className="font-semibold text-blue-700 hover:underline" href={`/laboratory/requests/${request.id}`}>Perform test</Link></td>
                </tr>
              ))}
              {labRequests.length === 0 && <tr><td colSpan={5} className="p-5 text-center text-slate-500">No laboratory test requests for this visit.</td></tr>}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Photos & Issues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Visit Photos */}
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Camera className="h-4 w-4 text-blue-600" /> Inspection Photos ({visitPhotos.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            {visitPhotos.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">No photos captured during this visit.</div>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {visitPhotos.map((p) => (
                  <div key={p.id} className="relative rounded border overflow-hidden aspect-square bg-slate-100">
                    <Image fill src={p.file_url} unoptimized alt={p.description || 'Visit photo'} className="w-full h-full object-cover" sizes="(max-width: 768px) 33vw, 160px" />
                    {p.original_url && <a href={p.original_url} target="_blank" rel="noreferrer" className="absolute bottom-1 left-1 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">Original</a>}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Visit Defects / Issues */}
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-600" /> Defect Issues Logged ({visitIssues.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 divide-y divide-slate-100">
            {visitIssues.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">No defects logged in this visit.</div>
            ) : (
              visitIssues.map((iss) => (
                <div key={iss.id} className="p-3 text-xs space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-700">{iss.issue_code}</span>
                    <IssueSeverityBadge severity={iss.severity} />
                    <IssueStatusBadge status={iss.status} />
                  </div>
                  <div className="font-bold text-slate-900">{iss.title}</div>
                  <div className="text-slate-600">{iss.description}</div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
