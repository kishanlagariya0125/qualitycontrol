import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  getSiteById,
  getSiteBasicById,
  getSiteProfileSummary,
  getSiteTimeline,
} from '@/lib/queries/sites';
import { getVisitsBySiteId } from '@/lib/queries/visits';
import { getIssuesBySiteId } from '@/lib/queries/issues';
import { getMeasurementsBySiteId, compareMeasurementsAcrossVisits } from '@/lib/queries/measurements';
import { getQualityTestsBySiteId } from '@/lib/queries/tests';
import { getPhotos } from '@/lib/queries/photos';
import { getReportsBySiteId, getDocumentsBySiteId } from '@/lib/queries/reports';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SiteStatusBadge, IssueSeverityBadge, IssueStatusBadge, TestResultBadge, VisitStatusBadge } from '@/components/status-badge';
import { formatDate, formatSiteLocation, formatStructureType, formatTestType, isUuid } from '@/lib/format';
import { requireAuth } from '@/lib/auth';
import { PhotoGallery } from '@/components/photos/photo-gallery';
import { SiteAccessRequestForm } from '@/components/site-access-request-form';
import { SiteAccessRequests } from '@/components/site-access-requests';
import { SiteAccessGrants } from '@/components/site-access-grants';
import { getSiteAccessRequestsForHost, getSiteGrantsForHost, getSiteAccessRequestStatus } from '@/lib/queries/site-access';
import {
  MapPin,
  Layers,
  PlusCircle,
  Edit,
  FileDown,
  Paperclip,
} from 'lucide-react';

interface SiteProfilePageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}

export default async function SiteProfilePage({ params, searchParams }: SiteProfilePageProps) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { tab } = await searchParams;
  const activeTab = tab || 'overview';
  const user = await requireAuth();

  const site = await getSiteById(id);
  if (!site) {
    const basic = await getSiteBasicById(id);
    if (!basic) notFound();
    return (
      <div className="max-w-2xl mx-auto modernize-card p-8 space-y-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#5D87FF]">Site access required</p>
          <h1 className="text-2xl font-extrabold text-[#2A3547] mt-1">{basic.site_name}</h1>
          <p className="font-mono text-sm text-[#5A6A85]">{basic.site_code}</p>
        </div>
        <div className="rounded-xl bg-[#F8FAFC] border border-[#EAEFF4] p-4 text-sm text-[#5A6A85]">
          <p className="font-semibold text-[#2A3547]">Basic location</p>
          <p>{[basic.address, basic.village, basic.taluka, basic.district, basic.state, basic.pincode].filter(Boolean).join(', ') || 'Location not provided'}</p>
        </div>
        <p className="text-sm text-[#5A6A85]">You can see this basic information. Request access to view and edit the complete site history.</p>
        <SiteAccessRequestForm siteId={id} initialStatus={await getSiteAccessRequestStatus(id, user.id)} />
      </div>
    );
  }

  const accessRequests = (user.role === 'ADMIN' || site.host_id === user.id)
    ? await getSiteAccessRequestsForHost(site.host_id || user.id)
    : [];
  const accessGrants = (user.role === 'ADMIN' || site.host_id === user.id)
    ? await getSiteGrantsForHost(id, site.host_id || user.id)
    : [];

  const summary = await getSiteProfileSummary(id);
  const visits = await getVisitsBySiteId(id);
  const issues = await getIssuesBySiteId(id);
  const measurements = await getMeasurementsBySiteId(id);
  const tests = await getQualityTestsBySiteId(id);
  const photos = await getPhotos({ siteId: id, limit: 50 });
  const reports = await getReportsBySiteId(id);
  const documents = await getDocumentsBySiteId(id);
  const timeline = await getSiteTimeline(id);
  const measurementComparison = await compareMeasurementsAcrossVisits(id);

  return (
    <div className="space-y-6">
      <SiteAccessRequests siteId={id} requests={accessRequests as { id: string; requester_name?: string; requester_email: string; created_at: string }[]} />
      <SiteAccessGrants siteId={id} grants={accessGrants} />
      {/* Site Header Banner - Modernize Gradient */}
      <div className="bg-gradient-to-r from-[#001138] to-[#001e66] text-white rounded-2xl p-6 shadow-md border border-blue-900/40">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-bold bg-[#ECF2FF] text-[#5D87FF] px-3 py-0.5 rounded-full border border-white/20">
                {site.site_code}
              </span>
              <span className="bg-[#5D87FF] text-white px-3 py-0.5 rounded-full text-xs font-bold">
                {formatStructureType(site.structure_type)}
              </span>
              <SiteStatusBadge status={site.status} />
            </div>

            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight mt-1">
              {site.site_name}
            </h1>

            <div className="flex items-center gap-3 text-xs text-blue-100 flex-wrap font-medium">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#49BEFF]" />
                {formatSiteLocation(site)}
              </span>
              {site.latitude && site.longitude && (
                <span className="font-mono text-blue-300">
                  (GPS: {site.latitude}, {site.longitude})
                </span>
              )}
            </div>
          </div>

          <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            {user && user.role !== 'VIEWER' && (
              <>
                <Button asChild size="sm" variant="outline" className="bg-white/10 text-white border-white/30 hover:bg-white/20 text-xs font-bold rounded-xl">
                  <Link href={`/sites/${id}/edit`}>
                    <Edit className="h-3.5 w-3.5 mr-1.5" /> Edit Site
                  </Link>
                </Button>
                <Button asChild size="sm" className="bg-[#5D87FF] hover:bg-[#4570EA] text-white font-bold text-xs shadow-xs rounded-xl px-4">
                  <Link href={`/sites/${id}/visits/new`}>
                    <PlusCircle className="h-3.5 w-3.5 mr-1.5" /> Record Visit
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Date Row */}
        <div className="mt-4 flex flex-col items-start gap-1 border-t border-white/15 pt-3 text-xs font-medium text-blue-200 sm:flex-row sm:items-center sm:justify-between">
          <div>First Inspection: <strong className="text-white font-bold">{formatDate(site.first_inspection_date)}</strong></div>
          <div>Last Inspection: <strong className="text-white font-bold">{formatDate(site.last_inspection_date)}</strong></div>
        </div>
      </div>

      {/* Modernize Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <div className="modernize-card p-3 text-center">
          <div className="text-[11px] font-bold text-[#5A6A85] uppercase">Visits</div>
          <div className="text-xl font-extrabold text-[#5D87FF] my-0.5">{summary?.total_visits || 0}</div>
          <div className="text-[10px] text-[#5A6A85] font-semibold">History Log</div>
        </div>

        <div className="modernize-card p-3 text-center">
          <div className="text-[11px] font-bold text-[#5A6A85] uppercase">Open Issues</div>
          <div className="text-xl font-extrabold text-[#FA896B] my-0.5">{summary?.open_issues || 0}</div>
          <div className="text-[10px] text-[#FA896B] font-bold">Active Defects</div>
        </div>

        <div className="modernize-card p-3 text-center">
          <div className="text-[11px] font-bold text-[#5A6A85] uppercase">Closed Issues</div>
          <div className="text-xl font-extrabold text-[#13DEB9] my-0.5">{summary?.closed_issues || 0}</div>
          <div className="text-[10px] text-[#13DEB9] font-bold">Resolved</div>
        </div>

        <div className="modernize-card p-3 text-center">
          <div className="text-[11px] font-bold text-[#5A6A85] uppercase">Re-inspections</div>
          <div className="text-xl font-extrabold text-[#6610f2] my-0.5">{summary?.total_reinspections || 0}</div>
          <div className="text-[10px] text-[#5A6A85] font-semibold">Verified</div>
        </div>

        <div className="modernize-card p-3 text-center">
          <div className="text-[11px] font-bold text-[#5A6A85] uppercase">Quality Tests</div>
          <div className="text-xl font-extrabold text-[#2A3547] my-0.5">{summary?.total_tests || 0}</div>
          <div className="text-[10px] text-[#5A6A85] font-semibold">Lab & Field</div>
        </div>

        <div className="modernize-card p-3 text-center">
          <div className="text-[11px] font-bold text-[#5A6A85] uppercase">PDF Reports</div>
          <div className="text-xl font-extrabold text-[#2A3547] my-0.5">{summary?.total_reports || 0}</div>
          <div className="text-[10px] text-[#5A6A85] font-semibold">Generated</div>
        </div>

        <div className="modernize-card p-3 text-center">
          <div className="text-[11px] font-bold text-[#5A6A85] uppercase">Site Photos</div>
          <div className="text-xl font-extrabold text-[#2A3547] my-0.5">{summary?.total_photos || 0}</div>
          <div className="text-[10px] text-[#5A6A85] font-semibold">Captured</div>
        </div>
      </div>

      {/* 10 Navigation Tabs */}
      <Tabs defaultValue={activeTab} className="w-full">
        <TabsList className="w-full flex overflow-x-auto justify-start bg-white p-1.5 rounded-xl border border-[#EAEFF4] gap-1 text-xs">
          <TabsTrigger value="overview" className="rounded-lg font-bold">Overview</TabsTrigger>
          <TabsTrigger value="visits" className="rounded-lg font-bold">Visits ({visits.length})</TabsTrigger>
          <TabsTrigger value="photos" className="rounded-lg font-bold">Photos ({photos.length})</TabsTrigger>
          <TabsTrigger value="observations" className="rounded-lg font-bold">Observations</TabsTrigger>
          <TabsTrigger value="measurements" className="rounded-lg font-bold">Measurements ({measurements.length})</TabsTrigger>
          <TabsTrigger value="tests" className="rounded-lg font-bold">Quality Tests ({tests.length})</TabsTrigger>
          <TabsTrigger value="issues" className="rounded-lg font-bold">Issues ({issues.length})</TabsTrigger>
          <TabsTrigger value="reports" className="rounded-lg font-bold">Reports ({reports.length})</TabsTrigger>
          <TabsTrigger value="documents" className="rounded-lg font-bold">Documents ({documents.length})</TabsTrigger>
          <TabsTrigger value="timeline" className="rounded-lg font-bold">Timeline ({timeline.length})</TabsTrigger>
        </TabsList>

        {/* TAB 1: OVERVIEW */}
        <TabsContent value="overview" className="space-y-4 pt-4">
          <Card className="modernize-card">
            <CardHeader className="pb-3 border-b border-[#EAEFF4]">
              <CardTitle className="text-base font-bold text-[#2A3547]">Structure Technical Specification</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs text-[#5A6A85] pt-4">
              <p className="leading-relaxed text-[#2A3547] font-medium">{site.description || 'No detailed technical description provided.'}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-[#EAEFF4]">
                <div><span className="font-bold text-[#2A3547]">Address:</span> {site.address || '—'}</div>
                <div><span className="font-bold text-[#2A3547]">Location:</span> {formatSiteLocation(site)}</div>
                <div><span className="font-bold text-[#2A3547]">Pincode:</span> {site.pincode || 'â€”'}</div>
              </div>
            </CardContent>
          </Card>

          {/* Previous vs Current Inspection Comparison Highlight */}
          {visits.length >= 2 && (
            <Card className="modernize-card bg-[#ECF2FF]/30 border-[#5D87FF]/30">
              <CardHeader className="pb-3 border-b border-[#5D87FF]/20">
                <CardTitle className="text-sm font-bold text-[#2A3547] flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#5D87FF]" /> Visit Comparison Highlight (Previous vs Current)
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-4">
                <div className="bg-white p-3.5 rounded-xl border border-[#EAEFF4]">
                  <div className="font-bold text-[#2A3547] mb-1">PREVIOUS VISIT (#{visits[1].visit_number} — {formatDate(visits[1].visit_date)})</div>
                  <p className="text-[#5A6A85] line-clamp-3">{visits[1].general_observation || visits[1].quality_observation || 'Observation recorded.'}</p>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-[#5D87FF]/40 shadow-xs">
                  <div className="font-bold text-[#5D87FF] mb-1">CURRENT VISIT (#{visits[0].visit_number} — {formatDate(visits[0].visit_date)})</div>
                  <p className="text-[#2A3547] line-clamp-3 font-medium">{visits[0].general_observation || visits[0].quality_observation || 'Observation recorded.'}</p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* TAB 2: VISITS */}
        <TabsContent value="visits" className="pt-4 space-y-3">
          <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
            <h3 className="font-bold text-[#2A3547] text-sm">Site Visit History Log</h3>
            <Button asChild size="sm" className="bg-[#5D87FF] hover:bg-[#4570EA] text-white text-xs font-bold rounded-xl">
              <Link href={`/sites/${id}/visits/new`}>+ Add New Visit</Link>
            </Button>
          </div>

          <div className="space-y-3">
            {visits.map((v) => (
              <Card key={v.id} className="modernize-card">
                <CardContent className="p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#5D87FF] bg-[#ECF2FF] px-2.5 py-0.5 rounded-full border border-[#5D87FF]/20">
                        Visit #{v.visit_number}
                      </span>
                      <span className="font-bold text-[#2A3547]">{formatDate(v.visit_date)}</span>
                      <VisitStatusBadge status={v.status} />
                    </div>
                    <div className="font-bold text-[#2A3547]">{v.purpose || 'Routine Site Inspection'}</div>
                    <div className="text-[#5A6A85]">Stage: {v.work_stage || 'N/A'} • Officer: {v.officer_name || 'QC Officer'}</div>
                  </div>
                  <Button asChild size="sm" variant="outline" className="text-xs shrink-0 rounded-xl border-[#EAEFF4] font-bold">
                    <Link href={`/sites/${id}/visits/${v.id}`}>View Visit Details</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* TAB 3: PHOTOS */}
        <TabsContent value="photos" className="pt-4 space-y-3">
          <PhotoGallery photos={photos} compact />
        </TabsContent>

        {/* TAB 4: OBSERVATIONS */}
        <TabsContent value="observations" className="pt-4 space-y-3">
          <Card className="modernize-card">
            <CardHeader className="pb-3 border-b border-[#EAEFF4]">
              <CardTitle className="text-sm font-bold text-[#2A3547]">Recorded Field Observations across Visits</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs pt-4">
              {visits.map((v) => (
                <div key={v.id} className="p-3.5 bg-[#F8FAFC] rounded-xl border border-[#EAEFF4] space-y-1">
                  <div className="font-bold text-[#5D87FF]">Visit #{v.visit_number} — {formatDate(v.visit_date)}</div>
                  {v.general_observation && <div><strong className="text-[#2A3547]">General:</strong> {v.general_observation}</div>}
                  {v.quality_observation && <div><strong className="text-[#2A3547]">Quality:</strong> {v.quality_observation}</div>}
                  {v.recommendations && <div className="text-[#5D87FF] font-semibold"><strong className="text-[#2A3547]">Recommendations:</strong> {v.recommendations}</div>}
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: MEASUREMENTS */}
        <TabsContent value="measurements" className="pt-4 space-y-3">
          <Card className="modernize-card">
            <CardHeader className="pb-3 border-b border-[#EAEFF4]">
              <CardTitle className="text-sm font-bold text-[#2A3547]">Measurement History & Visit Comparison</CardTitle>
            </CardHeader>
          <CardContent className="mobile-scroll-x p-0">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F8FAFC] border-b border-[#EAEFF4] font-bold text-[#2A3547]">
                  <tr>
                    <th className="p-3">Visit #</th>
                    <th className="p-3">Parameter</th>
                    <th className="p-3">Location / Chainage</th>
                    <th className="p-3">Reference Value</th>
                    <th className="p-3">Observed Value</th>
                    <th className="p-3">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEFF4]">
                  {measurementComparison.map((m, idx) => (
                    <tr key={idx} className="hover:bg-[#F8FAFC]">
                      <td className="p-3 font-mono font-bold text-[#5D87FF]">Visit #{m.visit_number}</td>
                      <td className="p-3 font-bold text-[#2A3547]">{m.parameter}</td>
                      <td className="p-3 text-[#5A6A85]">{m.location_or_chainage || '—'}</td>
                      <td className="p-3">{m.reference_value !== null ? `${m.reference_value} ${m.unit}` : '—'}</td>
                      <td className="p-3 font-extrabold text-[#2A3547]">{m.observed_value !== null ? `${m.observed_value} ${m.unit}` : '—'}</td>
                      <td className="p-3 text-[#5A6A85]">{m.remarks || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 6: QUALITY TESTS */}
        <TabsContent value="tests" className="pt-4 space-y-3">
          <Card className="modernize-card">
            <CardHeader className="pb-3 border-b border-[#EAEFF4]">
              <CardTitle className="text-sm font-bold text-[#2A3547]">Quality Tests Record</CardTitle>
            </CardHeader>
          <CardContent className="mobile-scroll-x p-0">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F8FAFC] border-b border-[#EAEFF4] font-bold text-[#2A3547]">
                  <tr>
                    <th className="p-3">Sample ID</th>
                    <th className="p-3">Material</th>
                    <th className="p-3">Test Type</th>
                    <th className="p-3">Test Date</th>
                    <th className="p-3">Result</th>
                    <th className="p-3">Laboratory</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEFF4]">
                  {tests.map((t) => (
                    <tr key={t.id} className="hover:bg-[#F8FAFC]">
                      <td className="p-3 font-mono text-[#5A6A85]">{t.sample_id || '—'}</td>
                      <td className="p-3 font-bold text-[#2A3547]">{t.material}</td>
                      <td className="p-3">{formatTestType(t.test_type)}</td>
                      <td className="p-3">{formatDate(t.test_date)}</td>
                      <td className="p-3"><TestResultBadge result={t.result} /></td>
                      <td className="p-3 text-[#5A6A85]">{t.laboratory || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 7: ISSUES */}
        <TabsContent value="issues" className="pt-4 space-y-3">
          <div className="space-y-3">
            {issues.map((iss) => (
              <Card key={iss.id} className="modernize-card">
                <CardContent className="p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#2A3547]">{iss.issue_code}</span>
                      <IssueSeverityBadge severity={iss.severity} />
                      <IssueStatusBadge status={iss.status} />
                    </div>
                    <span className="text-[#7C8FAC]">Reported: {formatDate(iss.reported_date)}</span>
                  </div>
                  <div className="font-bold text-[#2A3547] text-sm">{iss.title}</div>
                  <p className="text-[#5A6A85] leading-relaxed">{iss.description}</p>
                  {iss.recommended_action && (
                    <div className="bg-[#FEF5E5] text-[#FFAE1F] p-3 rounded-xl border border-[#FFAE1F]/20 font-medium">
                      <strong className="text-[#2A3547]">Action Directive:</strong> {iss.recommended_action}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* TAB 8: REPORTS */}
        <TabsContent value="reports" className="pt-4 space-y-3">
          <div className="space-y-3">
            {reports.map((r) => (
              <Card key={r.id} className="modernize-card flex flex-col items-start justify-between gap-3 p-4 text-xs sm:flex-row sm:items-center">
                <div className="min-w-0 space-y-1">
                  <div className="font-bold text-[#2A3547]">{r.title}</div>
                  <div className="text-[#5A6A85]">Generated on {formatDate(r.generated_at)} by {r.generator_name || 'QC Officer'}</div>
                </div>
                <Button asChild size="sm" variant="outline" className="text-xs rounded-xl border-[#EAEFF4] font-bold">
                  <a href={r.file_url || '#'} target="_blank" rel="noreferrer">
                    <FileDown className="h-4 w-4 mr-1 text-[#5D87FF]" /> PDF Report
                  </a>
                </Button>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* TAB 9: DOCUMENTS */}
        <TabsContent value="documents" className="pt-4 space-y-3">
          <div className="space-y-3">
            {documents.map((d) => (
              <Card key={d.id} className="modernize-card flex flex-col items-start justify-between gap-3 p-4 text-xs sm:flex-row sm:items-center">
                <div className="min-w-0 space-y-1">
                  <div className="font-bold text-[#2A3547] flex items-center gap-1.5">
                    <Paperclip className="h-3.5 w-3.5 text-[#5D87FF]" /> {d.title}
                  </div>
                  <div className="text-[#5A6A85]">Type: {d.doc_type} • Uploaded by {d.uploader_name || 'Officer'}</div>
                </div>
                <Button asChild size="sm" variant="outline" className="text-xs rounded-xl border-[#EAEFF4] font-bold">
                  <a href={d.file_url} target="_blank" rel="noreferrer">Download File</a>
                </Button>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* TAB 10: TIMELINE */}
        <TabsContent value="timeline" className="pt-4 space-y-3">
          <Card className="modernize-card">
            <CardHeader className="pb-3 border-b border-[#EAEFF4]">
              <CardTitle className="text-sm font-bold text-[#2A3547]">Chronological Site Activity Timeline</CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4 text-xs">
              {timeline.map((event, idx) => (
                <div key={idx} className="flex gap-3 items-start border-l-2 border-[#5D87FF] pl-3 pb-3">
                  <div className="space-y-0.5">
                    <div className="text-[11px] font-bold text-[#5D87FF]">{formatDate(event.date)}</div>
                    <div className="font-bold text-[#2A3547]">{event.title}</div>
                    {event.description && <div className="text-[#5A6A85] mt-1">{event.description}</div>}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
