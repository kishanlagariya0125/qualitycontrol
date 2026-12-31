import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Building2,
  Calendar,
  AlertTriangle,
  FileCheck2,
  Camera,
  MapPin,
  ArrowRight,
  Layers,
  PlusCircle,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  getDashboardStats,
  getUpcomingVisits,
  getRecentInspections,
  getOpenIssues,
  getPendingFailedTests,
  getRecentPhotos,
} from '@/lib/queries/dashboard';
import { IssueSeverityBadge, IssueStatusBadge, TestResultBadge } from '@/components/status-badge';
import { formatDate } from '@/lib/format';
import { requireAuth } from '@/lib/auth';
import { getLatestOfficerRoleRequest, getPendingOfficerRoleRequests } from '@/lib/queries/site-access';
import { OfficerRoleRequestPanel } from '@/components/officer-role-request-panel';
import { OfficerRoleAdminPanel } from '@/components/officer-role-admin-panel';
import { getSubdivisionsForUser } from '@/lib/queries/site-access';

export default async function DashboardPage() {
  const user = await requireAuth();
  const roleRequest = user.role === 'VIEWER' ? await getLatestOfficerRoleRequest(user.id) : null;
  const pendingRoleRequests = user.role === 'ADMIN' ? await getPendingOfficerRoleRequests() : [];
  const subdivisions = await getSubdivisionsForUser(user.id, user.role);
  const stats = await getDashboardStats();
  const upcomingVisits = await getUpcomingVisits(5);
  const recentInspections = await getRecentInspections(5);
  const openIssues = await getOpenIssues(5);
  const pendingTests = await getPendingFailedTests(5);
  const recentPhotos = await getRecentPhotos(6);

  return (
    <div className="space-y-6">
      {user.role === 'VIEWER' && <OfficerRoleRequestPanel status={roleRequest?.status || null} />}
      {user.role === 'ADMIN' && <OfficerRoleAdminPanel requests={pendingRoleRequests} />}
      <section className="space-y-3"><div className="flex items-center justify-between"><div><h2 className="text-lg font-bold text-[#2A3547]">Sub-divisions</h2><p className="text-sm text-[#5A6A85]">Open a sub-division to view its sites.</p></div><Button asChild size="sm" className="bg-[#5D87FF] text-white"><Link href="/subdivisions/new">Create sub-division</Link></Button></div>{subdivisions.length === 0 ? <div className="modernize-card p-5 text-sm text-[#5A6A85]">No sub-divisions yet. Create your first sub-division.</div> : <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{subdivisions.map((item) => <Link key={item.id} href={`/subdivisions/${item.id}`} className="modernize-card p-4 hover:border-[#5D87FF]"><h3 className="font-bold text-[#2A3547]">{item.name}</h3><p className="mt-1 text-xs text-[#5A6A85]">Deputy: {item.deputy_name}</p><p className="mt-2 text-sm font-semibold text-[#5D87FF]">{item.site_count} site(s)</p></Link>)}</div>}</section>
      {/* Modernize Dashboard Welcome Banner */}
      <div className="bg-gradient-to-r from-[#5D87FF] to-[#4570EA] text-white rounded-2xl p-6 shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-white/15 text-white px-3 py-1 rounded-full text-xs font-bold backdrop-blur-xs mb-2 border border-white/20">
            <Building2 className="h-3.5 w-3.5 text-white" />
            Narmada Water Resources, Water Supply & Kalpsar Department
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
            Quality Control Sub-Division, Jamnagar
          </h1>
          <p className="text-xs text-blue-100 mt-1 font-medium">
            Civil Engineering Site Inspection, Technical Auditing & Defect Management Dashboard
          </p>
        </div>
        <div className="flex w-full shrink-0 flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
          <Button asChild className="w-full bg-white px-4 text-xs font-bold text-[#5D87FF] shadow-xs hover:bg-blue-50 sm:w-auto">
            <Link href="/sites/new">
              <PlusCircle className="h-4 w-4 mr-1.5" />
              Create Site Record
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full bg-white/10 text-xs font-semibold text-white border-white/30 hover:bg-white/20 sm:w-auto">
            <Link href="/map">
              <MapPin className="h-4 w-4 mr-1.5 text-blue-200" />
              Division Map
            </Link>
          </Button>
        </div>
      </div>

      {/* Modernize Style KPI Summary Cards (NO Financial Metrics!) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {/* Total Sites */}
        <div className="modernize-card p-3.5 flex flex-col justify-between">
          <div className="text-[11px] font-bold text-[#5A6A85] uppercase tracking-wide">Total Sites</div>
          <div className="text-2xl font-extrabold text-[#5D87FF] my-1">{stats.totalSites}</div>
          <div className="text-[10px] text-[#5A6A85] font-semibold">Permanent Records</div>
        </div>

        {/* Today's Visits */}
        <div className="modernize-card p-3.5 flex flex-col justify-between bg-white">
          <div className="text-[11px] font-bold text-[#5A6A85] uppercase tracking-wide">Today&apos;s Visits</div>
          <div className="text-2xl font-extrabold text-[#2A3547] my-1">{stats.todaysVisits}</div>
          <div className="text-[10px] text-[#5D87FF] font-bold">Scheduled Today</div>
        </div>

        {/* Upcoming */}
        <div className="modernize-card p-3.5 flex flex-col justify-between bg-white">
          <div className="text-[11px] font-bold text-[#5A6A85] uppercase tracking-wide">Upcoming</div>
          <div className="text-2xl font-extrabold text-[#49BEFF] my-1">{stats.upcomingVisits}</div>
          <div className="text-[10px] text-[#5A6A85] font-semibold">Next 7 Days</div>
        </div>

        {/* Pending Inspections */}
        <div className="modernize-card p-3.5 flex flex-col justify-between bg-white">
          <div className="text-[11px] font-bold text-[#5A6A85] uppercase tracking-wide">Pending Review</div>
          <div className="text-2xl font-extrabold text-[#FFAE1F] my-1">{stats.pendingInspections}</div>
          <div className="text-[10px] text-[#5A6A85] font-semibold">Draft / Pending</div>
        </div>

        {/* Open Defects */}
        <div className="modernize-card p-3.5 flex flex-col justify-between bg-white">
          <div className="text-[11px] font-bold text-[#5A6A85] uppercase tracking-wide">Open Issues</div>
          <div className="text-2xl font-extrabold text-[#FA896B] my-1">{stats.openIssues}</div>
          <div className="text-[10px] text-[#FA896B] font-bold">Defects Active</div>
        </div>

        {/* Re-inspections */}
        <div className="modernize-card p-3.5 flex flex-col justify-between bg-white">
          <div className="text-[11px] font-bold text-[#5A6A85] uppercase tracking-wide">Re-inspections</div>
          <div className="text-2xl font-extrabold text-[#6610f2] my-1">{stats.reinspectionsDue}</div>
          <div className="text-[10px] text-[#5A6A85] font-semibold">Due Verification</div>
        </div>

        {/* Quality Tests */}
        <div className="modernize-card p-3.5 flex flex-col justify-between bg-white">
          <div className="text-[11px] font-bold text-[#5A6A85] uppercase tracking-wide">Quality Tests</div>
          <div className="text-2xl font-extrabold text-[#13DEB9] my-1">{stats.testsConducted}</div>
          <div className="text-[10px] text-[#13DEB9] font-bold">Lab & Field</div>
        </div>

        {/* PDF Reports */}
        <div className="modernize-card p-3.5 flex flex-col justify-between bg-white">
          <div className="text-[11px] font-bold text-[#5A6A85] uppercase tracking-wide">PDF Reports</div>
          <div className="text-2xl font-extrabold text-[#2A3547] my-1">{stats.totalReports}</div>
          <div className="text-[10px] text-[#5A6A85] font-semibold">Generated</div>
        </div>
      </div>

      {/* Main Dashboard Two-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Recent Inspections & Active Issues */}
        <div className="lg:col-span-2 space-y-6">
          {/* Recent Site Inspections */}
          <Card className="modernize-card overflow-hidden">
            <CardHeader className="flex flex-col items-start gap-2 border-b border-[#EAEFF4] pb-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base font-bold text-[#2A3547] flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#5D87FF]" /> Recent Site Inspection Visits
                </CardTitle>
                <CardDescription className="text-xs text-[#5A6A85]">
                  Chronological inspection visit history across Jamnagar division
                </CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm" className="text-xs text-[#5D87FF] font-bold">
                <Link href="/sites">View All Sites <ArrowRight className="h-3.5 w-3.5 ml-1" /></Link>
              </Button>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-[#EAEFF4]">
              {recentInspections.map((v) => (
                <div key={v.id} className="flex flex-col items-start justify-between gap-3 p-4 transition-colors hover:bg-[#F8FAFC] sm:flex-row sm:items-center">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold bg-[#ECF2FF] text-[#5D87FF] px-2 py-0.5 rounded-full border border-[#5D87FF]/20">
                        Visit #{v.visit_number}
                      </span>
                      <span className="text-xs text-[#7C8FAC]">•</span>
                      <span className="text-xs text-[#5A6A85] font-medium">{formatDate(v.visit_date)}</span>
                    </div>
                    <Link href={`/sites/${v.site_id}/visits/${v.id}`} className="font-bold text-[#2A3547] text-sm hover:text-[#5D87FF] transition-colors block truncate">
                      {v.site_name}
                    </Link>
                    <div className="text-xs text-[#5A6A85] line-clamp-1">
                      {v.general_observation || v.purpose || 'Site visit conducted.'}
                    </div>
                  </div>
                  <Button asChild size="sm" variant="outline" className="shrink-0 text-xs font-bold border-[#EAEFF4] text-[#2A3547]">
                    <Link href={`/sites/${v.site_id}/visits/${v.id}`}>
                      View Visit
                    </Link>
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Active Quality Defect Issues */}
          <Card className="modernize-card overflow-hidden">
            <CardHeader className="flex flex-col items-start gap-2 border-b border-[#EAEFF4] pb-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base font-bold text-[#2A3547] flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-[#FA896B]" /> Active Defect Issues
                </CardTitle>
                <CardDescription className="text-xs text-[#5A6A85]">
            Quality defects requiring contractor rectification or officer re-inspection
                </CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm" className="text-xs text-[#5D87FF] font-bold">
                <Link href="/sites">Filter by Defect <ArrowRight className="h-3.5 w-3.5 ml-1" /></Link>
              </Button>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-[#EAEFF4]">
              {openIssues.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#5A6A85]">No open quality defects currently logged.</div>
              ) : (
                openIssues.map((iss) => (
                  <div key={iss.id} className="p-4 hover:bg-[#F8FAFC] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#2A3547]">{iss.issue_code}</span>
                        <IssueSeverityBadge severity={iss.severity} />
                        <IssueStatusBadge status={iss.status} />
                      </div>
                      <Link href={`/sites/${iss.site_id}/issues`} className="font-bold text-[#2A3547] text-sm hover:text-[#5D87FF] block">
                        {iss.title}
                      </Link>
                      <div className="text-xs text-[#5A6A85] font-medium">
                        Site: {iss.site_name} • Reported: {formatDate(iss.reported_date)}
                      </div>
                    </div>
                    <Button asChild size="sm" variant="secondary" className="bg-[#ECF2FF] text-[#5D87FF] hover:bg-[#5D87FF] hover:text-white text-xs shrink-0 font-bold">
                      <Link href={`/sites/${iss.site_id}/issues`}>
                        Issue Details
                      </Link>
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Upcoming Inspections, Quality Tests & Recent Photos */}
        <div className="space-y-6">
          {/* Upcoming Field Inspections */}
          <Card className="modernize-card overflow-hidden">
            <CardHeader className="pb-3 border-b border-[#EAEFF4]">
              <CardTitle className="text-sm font-bold text-[#2A3547] flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#5D87FF]" /> Scheduled Inspections
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-[#EAEFF4]">
              {upcomingVisits.map((uv) => (
                <div key={uv.id} className="flex items-center justify-between gap-3 p-3.5 text-xs hover:bg-[#F8FAFC]">
                  <div className="min-w-0">
                    <div className="font-bold text-[#2A3547]">{uv.site_name}</div>
                    <div className="text-[#5A6A85]">{uv.village} • Date: {formatDate(uv.next_inspection_date)}</div>
                  </div>
                  <Button asChild size="xs" variant="outline" className="border-[#EAEFF4] text-[#5D87FF] font-bold">
                    <Link href={`/sites/${uv.site_id}`}>View Site</Link>
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Pending Material & Quality Tests */}
          <Card className="modernize-card overflow-hidden">
            <CardHeader className="pb-3 border-b border-[#EAEFF4]">
              <CardTitle className="text-sm font-bold text-[#2A3547] flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-[#13DEB9]" /> Quality Tests Log
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-[#EAEFF4]">
              {pendingTests.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 p-3.5 text-xs hover:bg-[#F8FAFC]">
                  <div className="min-w-0">
                    <div className="font-bold text-[#2A3547]">{t.material} ({t.test_type})</div>
                    <div className="text-[#5A6A85]">{t.site_name} • Sample: {t.sample_id || 'N/A'}</div>
                  </div>
                  <TestResultBadge result={t.result} />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Recent Site Photo Gallery */}
          <Card className="modernize-card overflow-hidden">
            <CardHeader className="pb-3 border-b border-[#EAEFF4]">
              <CardTitle className="text-sm font-bold text-[#2A3547] flex items-center gap-2">
                <Camera className="h-4 w-4 text-[#5D87FF]" /> Site Photo Gallery
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3.5">
              <div className="grid grid-cols-3 gap-2">
                {recentPhotos.map((p) => (
                  <Link key={p.id} href={`/sites/${p.site_id}/photos`} className="group relative rounded-lg overflow-hidden aspect-square bg-slate-100 border border-[#EAEFF4]">
                    <Image
                      fill
                      src={p.file_url}
                      unoptimized
                      alt={p.description || 'Site photo'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      sizes="(max-width: 768px) 33vw, 160px"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 flex items-end">
                      <span className="text-[9px] text-white font-semibold line-clamp-1">{p.site_name}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
