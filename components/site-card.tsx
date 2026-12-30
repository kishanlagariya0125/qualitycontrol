import React from 'react';
import Link from 'next/link';
import { MapPin, Calendar, Layers, AlertCircle, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { SiteStatusBadge } from '@/components/status-badge';
import { Site } from '@/lib/types';
import { formatDate, formatSiteLocation, formatStructureType } from '@/lib/format';

interface SiteCardProps {
  site: Site & {
    visit_count?: number;
    open_issues_count?: number;
    closed_issues_count?: number;
    can_access?: boolean;
  };
}

export function SiteCard({ site }: SiteCardProps) {
  return (
    <Card className="modernize-card flex flex-col justify-between overflow-hidden">
      <CardHeader className="pb-3 pt-4 px-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <span className="text-[11px] font-mono font-bold bg-[#ECF2FF] text-[#5D87FF] px-2 py-0.5 rounded-full border border-[#5D87FF]/20">
            {site.site_code}
          </span>
          <SiteStatusBadge status={site.status} />
        </div>
        <Link href={`/sites/${site.id}`} className="group block">
          <h3 className="font-bold text-[#2A3547] text-base leading-snug group-hover:text-[#5D87FF] transition-colors line-clamp-2">
            {site.site_name}
          </h3>
        </Link>
        <div className="flex items-center gap-1.5 text-xs text-[#5A6A85] font-medium pt-0.5">
          <span className="bg-[#EBF3FE] text-[#539BFF] px-2 py-0.5 rounded font-bold text-[11px]">
            {formatStructureType(site.structure_type)}
          </span>
          <span>•</span>
          <span className="inline-flex items-center gap-1 text-[#5A6A85] truncate">
            <MapPin className="h-3.5 w-3.5 text-[#5D87FF] shrink-0" />
            {formatSiteLocation(site, 'Location not provided')}
          </span>
        </div>
      </CardHeader>

      <CardContent className="px-4 py-3 text-xs text-[#5A6A85] border-t border-b border-[#EAEFF4] bg-[#F8FAFC]">
        {site.can_access === false ? (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-3 text-amber-800">
            Basic information only. Open the site to request access from its host.
          </div>
        ) : (
          <>
        <div className="grid grid-cols-2 gap-2 py-0.5">
          <div className="flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-[#5D87FF] shrink-0" />
            <span>Visits: <strong className="text-[#2A3547] font-bold">{site.visit_count ?? 0}</strong></span>
          </div>
          <div className="flex items-center gap-1.5">
            <AlertCircle className={`h-3.5 w-3.5 shrink-0 ${site.open_issues_count ? 'text-[#FA896B]' : 'text-[#7C8FAC]'}`} />
            <span>Open Defects: <strong className={site.open_issues_count ? 'text-[#FA896B] font-bold' : 'text-[#2A3547]'}>{site.open_issues_count ?? 0}</strong></span>
          </div>
        </div>
          </>
        )}
        <div className="flex items-center justify-between text-[11px] text-[#7C8FAC] pt-2 border-t border-[#EAEFF4] mt-2">
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3 text-[#7C8FAC]" /> First: {formatDate(site.first_inspection_date)}
          </span>
          <span className="flex items-center gap-1 font-semibold text-[#2A3547]">
            Last: {formatDate(site.last_inspection_date)}
          </span>
        </div>
      </CardContent>

      <CardFooter className="px-4 py-3 bg-white">
        <Link
          href={`/sites/${site.id}`}
          className="w-full inline-flex items-center justify-between text-xs font-bold text-[#5D87FF] hover:text-[#4570EA] group"
        >
          <span>{site.can_access === false ? 'View site / Request access' : 'Open Site Profile & History'}</span>
          <ArrowRight className="h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
        </Link>
      </CardFooter>
    </Card>
  );
}
