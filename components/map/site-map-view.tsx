'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { Filter, Search, MapPin, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatSiteLocation, formatSiteStatus, formatStructureType } from '@/lib/format';
import { structureTypes, siteStatuses } from '@/lib/validations';

export interface MapSiteItem {
  id: string;
  site_code: string;
  site_name: string;
  structure_type: string;
  village: string | null;
  taluka: string | null;
  district: string | null;
  state: string | null;
  pincode: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  status: string;
  last_inspection_date: string | null;
  open_issues_count: number;
}

interface SiteMapViewProps {
  sites: MapSiteItem[];
  mappedSiteCount?: number;
  unmappedSiteCount?: number;
}

const LeafletMap = dynamic(() => import('./leaflet-map').then((module) => module.LeafletMap), {
  ssr: false,
  loading: () => <div className="flex min-h-[560px] items-center justify-center bg-slate-100 text-xs text-slate-500">Loading geographic map...</div>,
});

function hasCoordinates(site: MapSiteItem) {
  return site.latitude !== null && site.longitude !== null && Number.isFinite(site.latitude) && Number.isFinite(site.longitude);
}

export function SiteMapView({ sites, mappedSiteCount = sites.filter(hasCoordinates).length, unmappedSiteCount = 0 }: SiteMapViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedTaluka, setSelectedTaluka] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(sites.find(hasCoordinates)?.id || sites[0]?.id || null);

  const talukas = useMemo(() => Array.from(new Set(sites.map((site) => site.taluka).filter((taluka): taluka is string => Boolean(taluka)))).sort(), [sites]);
  const typeCounts = useMemo(() => sites.reduce<Record<string, number>>((counts, site) => {
    counts[site.structure_type] = (counts[site.structure_type] || 0) + 1;
    return counts;
  }, { ALL: sites.length }), [sites]);

  const filteredSites = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    return sites.filter((site) => {
      const searchable = [site.site_name, site.site_code, site.village, site.taluka, site.district, site.state, site.pincode, site.address]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return (!term || searchable.includes(term))
        && (selectedType === 'ALL' || site.structure_type === selectedType)
        && (selectedTaluka === 'ALL' || site.taluka === selectedTaluka)
        && (selectedStatus === 'ALL' || site.status === selectedStatus);
    });
  }, [searchQuery, selectedStatus, selectedTaluka, selectedType, sites]);

  const selectedSite = filteredSites.find((site) => site.id === selectedSiteId) || filteredSites.find(hasCoordinates) || filteredSites[0] || null;
  const visibleMappedCount = filteredSites.filter(hasCoordinates).length;

  return (
    <div className="space-y-5">
      <Card className="modernize-card bg-white p-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="relative w-full xl:max-w-sm">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8FAC]" />
            <input type="search" placeholder="Search site, code, village, district, pincode..." value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} className="w-full rounded-xl border border-[#EAEFF4] bg-[#F8FAFC] py-2 pl-10 pr-4 text-xs font-medium text-[#2A3547] placeholder-[#7C8FAC] focus:border-[#5D87FF] focus:outline-none focus:ring-1 focus:ring-[#5D87FF]" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="mr-1 flex items-center gap-1.5 text-xs font-semibold text-[#5A6A85]"><Filter className="h-3.5 w-3.5 text-[#5D87FF]" /> Filters</div>
            <select value={selectedTaluka} onChange={(event) => setSelectedTaluka(event.target.value)} className="rounded-xl border border-[#EAEFF4] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#2A3547] focus:border-[#5D87FF] focus:outline-none">
              <option value="ALL">All Talukas</option>
              {talukas.map((taluka) => <option key={taluka} value={taluka}>{taluka}</option>)}
            </select>
            <select value={selectedStatus} onChange={(event) => setSelectedStatus(event.target.value)} className="rounded-xl border border-[#EAEFF4] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#2A3547] focus:border-[#5D87FF] focus:outline-none">
              <option value="ALL">All Statuses</option>
              {siteStatuses.map((status) => <option key={status} value={status}>{formatSiteStatus(status)}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 overflow-x-auto border-t border-[#EAEFF4] pt-3 pb-1">
          <button type="button" onClick={() => setSelectedType('ALL')} className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold ${selectedType === 'ALL' ? 'bg-[#5D87FF] text-white' : 'bg-[#F4F7FB] text-[#5A6A85]'}`}>All Structures <span className="ml-1 rounded-full bg-white/20 px-1.5">{typeCounts.ALL || 0}</span></button>
          {structureTypes.map((type) => <button key={type} type="button" onClick={() => setSelectedType(type)} className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold ${selectedType === type ? 'bg-[#5D87FF] text-white' : 'bg-[#F4F7FB] text-[#5A6A85]'}`}>{formatStructureType(type)} <span className="ml-1 rounded-full bg-black/5 px-1.5">{typeCounts[type] || 0}</span></button>)}
        </div>
      </Card>

      {unmappedSiteCount > 0 && <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><span>{unmappedSiteCount} site{unmappedSiteCount === 1 ? '' : 's'} do not have valid coordinates and are kept in the Site Directory but not plotted on this map.</span></div>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="modernize-card overflow-hidden bg-white lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between border-b border-[#EAEFF4] bg-[#F8FAFC] p-4">
            <div><CardTitle className="flex items-center gap-2 text-sm font-extrabold text-[#2A3547]"><MapPin className="h-4 w-4 text-[#5D87FF]" /> Real Geographic Site Map</CardTitle><p className="mt-0.5 text-[11px] font-medium text-[#5A6A85]">OpenStreetMap basemap with stored site coordinates</p></div>
            <span className="rounded-full border border-[#5D87FF]/20 bg-[#ECF2FF] px-2.5 py-1 text-[11px] font-bold text-[#5D87FF]">{visibleMappedCount} mapped visible</span>
          </CardHeader>
          <LeafletMap sites={filteredSites} selectedSiteId={selectedSite?.id || null} onSelectSite={setSelectedSiteId} />
        </Card>

        <Card className="modernize-card flex h-full flex-col bg-white">
          <CardHeader className="border-b border-[#EAEFF4] p-4"><CardTitle className="text-sm font-extrabold text-[#2A3547]">Site Directory</CardTitle><p className="mt-0.5 text-[11px] font-medium text-[#5A6A85]">Showing {visibleMappedCount} mapped of {filteredSites.length} matching sites · {mappedSiteCount} mapped overall</p></CardHeader>
          <CardContent className="max-h-[560px] flex-1 space-y-2.5 overflow-y-auto p-3">
            {filteredSites.map((site) => <button key={site.id} type="button" onClick={() => setSelectedSiteId(site.id)} className={`w-full space-y-2 rounded-xl border p-3.5 text-left transition-all ${site.id === selectedSite?.id ? 'border-[#5D87FF] bg-[#ECF2FF]/70 shadow-xs' : 'border-[#EAEFF4] bg-white hover:border-[#5D87FF]/50 hover:bg-[#F8FAFC]'}`}>
              <div className="flex items-center justify-between gap-2"><span className="rounded bg-[#ECF2FF] px-2 py-0.5 font-mono text-[11px] font-bold text-[#5D87FF]">{site.site_code}</span><span className="text-[10px] font-bold text-[#5A6A85]">{formatSiteStatus(site.status)}</span></div>
              <div className="line-clamp-1 text-xs font-bold text-[#2A3547]">{site.site_name}</div>
              <div className="flex items-start justify-between gap-2 text-[11px] font-medium text-[#5A6A85]"><span className="line-clamp-2">{formatSiteLocation(site)}</span>{site.open_issues_count > 0 && <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#FDEDE8] px-2 py-0.5 text-[10px] font-bold text-[#FA896B]"><AlertTriangle className="h-3 w-3" /> {site.open_issues_count}</span>}</div>
              {!hasCoordinates(site) && <div className="text-[10px] font-semibold text-amber-700">Location not available on map</div>}
            </button>)}
            {filteredSites.length === 0 && <div className="py-12 text-center text-xs text-[#5A6A85]">No mapped sites match the current filters.</div>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
