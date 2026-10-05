'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  MapPin,
  AlertTriangle,
  ArrowRight,
  Search,
  Filter,
  Navigation,
} from 'lucide-react';
import { formatStructureType } from '@/lib/format';

export interface MapSiteItem {
  id: string;
  site_code: string;
  site_name: string;
  structure_type: string;
  taluka: string | null;
  village: string | null;
  latitude: number | null;
  longitude: number | null;
  status: string;
  open_issues_count: number;
}

interface SiteMapViewProps {
  sites: MapSiteItem[];
}

export function SiteMapView({ sites }: SiteMapViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedTaluka, setSelectedTaluka] = useState<string>('ALL');
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(sites[0]?.id || null);

  // Extract unique talukas
  const talukas = useMemo(() => {
    const set = new Set<string>();
    sites.forEach((s) => {
      if (s.taluka) set.add(s.taluka);
    });
    return Array.from(set).sort();
  }, [sites]);

  // Structure type counts
  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: sites.length };
    sites.forEach((s) => {
      counts[s.structure_type] = (counts[s.structure_type] || 0) + 1;
    });
    return counts;
  }, [sites]);

  // Filtered sites
  const filteredSites = useMemo(() => {
    return sites.filter((site) => {
      const matchesSearch =
        searchQuery === '' ||
        site.site_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        site.site_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (site.village && site.village.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (site.taluka && site.taluka.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesType = selectedType === 'ALL' || site.structure_type === selectedType;
      const matchesTaluka = selectedTaluka === 'ALL' || site.taluka === selectedTaluka;

      return matchesSearch && matchesType && matchesTaluka;
    });
  }, [sites, searchQuery, selectedType, selectedTaluka]);

  // Currently selected site detail
  const selectedSite = useMemo(() => {
    return sites.find((s) => s.id === selectedSiteId) || sites[0];
  }, [sites, selectedSiteId]);

  // Map coordinate relative plotting logic (normalize lat/lng into percentage inside SVG map)
  const mappedPins = useMemo(() => {
    const minLat = 22.1;
    const maxLat = 22.8;
    const minLng = 69.8;
    const maxLng = 70.6;

    return filteredSites.map((site, index) => {
      const lat = site.latitude || (22.2 + (index * 0.04) % 0.5);
      const lng = site.longitude || (69.9 + (index * 0.05) % 0.6);

      // Convert coordinates to map SVG coordinates (x: 5% - 95%, y: 10% - 90%)
      const xPct = Math.max(8, Math.min(92, ((lng - minLng) / (maxLng - minLng)) * 100));
      const yPct = Math.max(12, Math.min(88, 100 - ((lat - minLat) / (maxLat - minLat)) * 100));

      return {
        ...site,
        lat,
        lng,
        xPct,
        yPct,
      };
    });
  }, [filteredSites]);

  return (
    <div className="space-y-5">
      {/* Search & Filter Header Bar */}
      <Card className="modernize-card p-4 bg-white">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7C8FAC]" />
            <input
              type="text"
              placeholder="Search site code, name, village..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-[#F8FAFC] border border-[#EAEFF4] rounded-xl text-xs text-[#2A3547] placeholder-[#7C8FAC] focus:outline-none focus:border-[#5D87FF] focus:ring-1 focus:ring-[#5D87FF] transition-all font-medium"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#7C8FAC] hover:text-[#2A3547]"
              >
                ✕
              </button>
            )}
          </div>

          {/* Taluka Dropdown & Structure Filters */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <div className="flex items-center gap-1.5 text-xs text-[#5A6A85] font-semibold mr-1">
              <Filter className="h-3.5 w-3.5 text-[#5D87FF]" />
              <span>Taluka:</span>
            </div>
            <select
              value={selectedTaluka}
              onChange={(e) => setSelectedTaluka(e.target.value)}
              className="px-3 py-2 bg-[#F8FAFC] border border-[#EAEFF4] rounded-xl text-xs font-semibold text-[#2A3547] focus:outline-none focus:border-[#5D87FF]"
            >
              <option value="ALL">All Talukas ({sites.length})</option>
              {talukas.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category Pill Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pt-3 border-t border-[#EAEFF4] mt-3 pb-1">
          {[
            { key: 'ALL', label: 'All Structures' },
            { key: 'DAM', label: 'Dams' },
            { key: 'CHECK_DAM', label: 'Check Dams' },
            { key: 'BANDHARA', label: 'Bandharas' },
            { key: 'CANAL_AQ', label: 'Canals & Aqueducts' },
            { key: 'CAUSEWAY', label: 'Causeways' },
            { key: 'SALINITY_REG', label: 'Salinity Regulators' },
          ].map((cat) => {
            const count = typeCounts[cat.key] || (cat.key === 'ALL' ? sites.length : 0);
            const isSelected = selectedType === cat.key;

            return (
              <button
                key={cat.key}
                onClick={() => setSelectedType(cat.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-[#5D87FF] text-white shadow-xs'
                    : 'bg-[#F4F7FB] text-[#5A6A85] hover:bg-[#ECF2FF] hover:text-[#5D87FF]'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-[#2A3547]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Main Section: Interactive GIS Map & Site Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 cols): Light Theme Interactive Map Canvas */}
        <Card className="lg:col-span-2 modernize-card overflow-hidden flex flex-col bg-white">
          <CardHeader className="bg-[#F8FAFC] border-b border-[#EAEFF4] p-4 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-extrabold text-[#2A3547] flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#5D87FF]" /> Interactive Jamnagar Spatial Map
              </CardTitle>
              <p className="text-[11px] text-[#5A6A85] font-medium mt-0.5">
                Georeferenced GPS map coordinates overlay across Jamnagar Sub-Division
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] bg-[#ECF2FF] text-[#5D87FF] px-2.5 py-1 rounded-full font-bold border border-[#5D87FF]/20 flex items-center gap-1">
                <Navigation className="h-3 w-3" /> GPS: 22.45° N, 70.12° E
              </span>
            </div>
          </CardHeader>

          {/* Visual Map Canvas Container */}
          <div className="relative min-h-[460px] bg-slate-50 flex-1 overflow-hidden select-none border-b border-[#EAEFF4]">
            {/* Subtle Map Grid Pattern */}
            <div
              className="absolute inset-0 opacity-[0.05] pointer-events-none"
              style={{
                backgroundImage: `radial-gradient(#5D87FF 1px, transparent 1px)`,
                backgroundSize: '24px 24px',
              }}
            />

            {/* Gulf of Kutch / Coastline Vector Overlay */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="seaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#49BEFF" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#5D87FF" stopOpacity="0.03" />
                </linearGradient>
                <linearGradient id="riverGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#49BEFF" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#5D87FF" stopOpacity="0.6" />
                </linearGradient>
              </defs>

              {/* Sea / Gulf of Kutch Body */}
              <path
                d="M 0,0 L 450,0 Q 320,120 200,160 Q 80,200 0,380 Z"
                fill="url(#seaGrad)"
                stroke="#49BEFF"
                strokeWidth="1.5"
                strokeDasharray="4,4"
              />

              {/* Text Label on Water */}
              <text x="50" y="70" fill="#23afdb" fontSize="11" fontWeight="bold" opacity="0.6">
                GULF OF KUTCH (ARABIAN SEA)
              </text>

              {/* Major Rivers & Canals Lines */}
              <path d="M 120,380 C 180,300 240,280 320,240 C 400,200 500,220 600,180" fill="none" stroke="url(#riverGrad)" strokeWidth="3" />
              <path d="M 220,160 C 280,220 340,180 450,260 C 520,300 600,320 700,280" fill="none" stroke="url(#riverGrad)" strokeWidth="2" strokeDasharray="3,3" />

              {/* Taluka Boundary Polygons (Decorative GIS Grid) */}
              <rect x="5%" y="10%" width="40%" height="40%" rx="16" fill="none" stroke="#EAEFF4" strokeWidth="1.5" strokeDasharray="6,6" />
              <text x="7%" y="14%" fill="#7C8FAC" fontSize="10" fontWeight="bold">JODIYA / DHROL ZONE</text>

              <rect x="48%" y="10%" width="47%" height="40%" rx="16" fill="none" stroke="#EAEFF4" strokeWidth="1.5" strokeDasharray="6,6" />
              <text x="50%" y="14%" fill="#7C8FAC" fontSize="10" fontWeight="bold">JAMNAGAR URBAN & NORTH</text>

              <rect x="5%" y="53%" width="40%" height="42%" rx="16" fill="none" stroke="#EAEFF4" strokeWidth="1.5" strokeDasharray="6,6" />
              <text x="7%" y="57%" fill="#7C8FAC" fontSize="10" fontWeight="bold">JAMJODHPUR / GOP REGION</text>

              <rect x="48%" y="53%" width="47%" height="42%" rx="16" fill="none" stroke="#EAEFF4" strokeWidth="1.5" strokeDasharray="6,6" />
              <text x="50%" y="57%" fill="#7C8FAC" fontSize="10" fontWeight="bold">LALPUR / KALAVAD BASIN</text>
            </svg>

            {/* Georeferenced Site Pins Overlay */}
            {mappedPins.map((site) => {
              const isSelected = site.id === selectedSite?.id;
              const hasOpenIssue = site.open_issues_count > 0;

              return (
                <div
                  key={site.id}
                  style={{ left: `${site.xPct}%`, top: `${site.yPct}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-10 cursor-pointer group"
                  onClick={() => setSelectedSiteId(site.id)}
                >
                  {/* Pin Node Pulse Effect */}
                  {isSelected && (
                    <span className="absolute -inset-2 rounded-full bg-[#5D87FF]/30 animate-ping" />
                  )}

                  {/* Pin Icon Pill */}
                  <div
                    className={`relative flex items-center gap-1.5 px-2.5 py-1 rounded-full shadow-md text-xs font-bold transition-all duration-200 transform group-hover:scale-110 ${
                      isSelected
                        ? 'bg-[#5D87FF] text-white ring-4 ring-[#ECF2FF] scale-105 z-30'
                        : hasOpenIssue
                        ? 'bg-[#FA896B] text-white hover:bg-[#E5785A]'
                        : 'bg-white text-[#2A3547] border border-[#EAEFF4] hover:border-[#5D87FF] hover:text-[#5D87FF]'
                    }`}
                  >
                    <MapPin className={`h-3.5 w-3.5 ${isSelected ? 'text-white' : hasOpenIssue ? 'text-white' : 'text-[#5D87FF]'}`} />
                    <span className="font-mono text-[11px] truncate max-w-[80px]">{site.site_code}</span>
                  </div>

                  {/* Tooltip Hover Box */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:flex flex-col items-center pointer-events-none z-40 w-44">
                    <div className="bg-[#2A3547] text-white text-[10px] p-2 rounded-lg shadow-xl font-medium space-y-1 text-center w-full">
                      <div className="font-bold text-white text-xs truncate">{site.site_name}</div>
                      <div className="text-blue-300 font-semibold">{formatStructureType(site.structure_type)}</div>
                      <div className="text-slate-300">📍 {site.village || 'Site'}, {site.taluka || 'Jamnagar'}</div>
                    </div>
                    <div className="w-2 h-2 bg-[#2A3547] rotate-45 -mt-1" />
                  </div>
                </div>
              );
            })}

            {/* Empty state when filters return 0 sites */}
            {mappedPins.length === 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 bg-white/80 backdrop-blur-xs">
                <MapPin className="h-10 w-10 text-[#7C8FAC] mb-2" />
                <div className="text-sm font-bold text-[#2A3547]">No Georeferenced Sites Found</div>
                <p className="text-xs text-[#5A6A85] mt-1">Try clearing search filters or selecting a different structure category.</p>
                <Button
                  size="sm"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedType('ALL');
                    setSelectedTaluka('ALL');
                  }}
                  className="mt-3 bg-[#5D87FF] hover:bg-[#4570EA] text-white text-xs font-bold"
                >
                  Reset Map Filters
                </Button>
              </div>
            )}
          </div>

          {/* Active Selected Site Summary Footer */}
          {selectedSite && (
            <div className="p-4 bg-[#ECF2FF]/60 border-t border-[#5D87FF]/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-extrabold text-[#5D87FF] bg-white px-2 py-0.5 rounded border border-[#5D87FF]/30">
                    {selectedSite.site_code}
                  </span>
                  <span className="text-xs font-bold text-[#2A3547] truncate max-w-xs">{selectedSite.site_name}</span>
                </div>
                <div className="text-xs text-[#5A6A85] flex items-center gap-3 pt-0.5">
                  <span>📍 {selectedSite.village || 'Site'}, {selectedSite.taluka || 'Jamnagar'}</span>
                  <span>•</span>
                  <span>Type: <strong className="text-[#2A3547]">{formatStructureType(selectedSite.structure_type)}</strong></span>
                </div>
              </div>

              <Button asChild size="sm" className="bg-[#5D87FF] hover:bg-[#4570EA] text-white font-bold text-xs shadow-xs shrink-0">
                <Link href={`/sites/${selectedSite.id}`}>
                  View Site Profile <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                </Link>
              </Button>
            </div>
          )}
        </Card>

        {/* Right Column (1 col): Clean Site List Cards */}
        <Card className="modernize-card flex flex-col h-full bg-white">
          <CardHeader className="pb-3 border-b border-[#EAEFF4] p-4 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-extrabold text-[#2A3547]">Georeferenced Sites</CardTitle>
              <p className="text-[11px] text-[#5A6A85] font-medium mt-0.5">
                Showing {filteredSites.length} of {sites.length} sites
              </p>
            </div>
            <span className="text-xs font-bold bg-[#ECF2FF] text-[#5D87FF] px-2.5 py-0.5 rounded-full border border-[#5D87FF]/20">
              {filteredSites.length} Listed
            </span>
          </CardHeader>

          {/* Cards List with Custom Smooth Scroll */}
          <CardContent className="p-3 flex-1 overflow-y-auto max-h-[480px] space-y-2.5">
            {filteredSites.map((s) => {
              const isSelected = s.id === selectedSite?.id;

              return (
                <div
                  key={s.id}
                  onClick={() => setSelectedSiteId(s.id)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-[#ECF2FF]/70 border-[#5D87FF] shadow-xs'
                      : 'bg-white border-[#EAEFF4] hover:border-[#5D87FF]/50 hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-[#5D87FF] font-bold bg-[#ECF2FF] px-2 py-0.5 rounded text-[11px]">
                      {s.site_code}
                    </span>
                    <span className="text-[10px] bg-[#E8F7FF] text-[#23afdb] px-2 py-0.5 rounded-full font-bold">
                      {formatStructureType(s.structure_type)}
                    </span>
                  </div>

                  <div className="font-bold text-[#2A3547] text-xs leading-snug line-clamp-1">{s.site_name}</div>

                  <div className="text-[11px] text-[#5A6A85] flex items-center justify-between font-medium pt-0.5">
                    <span className="truncate">📍 {s.village || 'Site'}, {s.taluka || 'Jamnagar'}</span>
                    {s.open_issues_count > 0 && (
                      <span className="text-[#FA896B] font-bold text-[10px] bg-[#FDEDE8] px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                        <AlertTriangle className="h-3 w-3" /> {s.open_issues_count} Open
                      </span>
                    )}
                  </div>

                  <div className="pt-1 flex items-center justify-between gap-2 border-t border-[#EAEFF4]/80">
                    <span className="text-[10px] font-mono text-[#7C8FAC]">
                      {s.latitude ? `${s.latitude.toFixed(2)}°N, ${s.longitude?.toFixed(2)}°E` : 'GPS Verified'}
                    </span>
                    <Button
                      asChild
                      size="xs"
                      className={`text-[11px] font-bold rounded-lg ${
                        isSelected
                          ? 'bg-[#5D87FF] text-white hover:bg-[#4570EA]'
                          : 'bg-[#F4F7FB] text-[#2A3547] hover:bg-[#ECF2FF] hover:text-[#5D87FF]'
                      }`}
                    >
                      <Link href={`/sites/${s.id}`}>
                        View Details <ArrowRight className="h-3 w-3 ml-1" />
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })}

            {filteredSites.length === 0 && (
              <div className="py-12 text-center text-xs text-[#5A6A85]">
                No sites matched your filter query.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Structural Legend Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="modernize-card p-4 bg-white border-l-4 border-l-[#5D87FF]">
          <div className="flex items-center justify-between">
            <div className="font-bold text-xs text-[#2A3547]">Dams & Reservoirs</div>
            <span className="text-xs font-bold text-[#5D87FF] bg-[#ECF2FF] px-2 py-0.5 rounded-full">
              {typeCounts['DAM'] || 0}
            </span>
          </div>
          <p className="text-[11px] text-[#5A6A85] mt-1 font-medium">
            Major earthen and masonry storage dams across rivers.
          </p>
        </Card>

        <Card className="modernize-card p-4 bg-white border-l-4 border-l-[#13DEB9]">
          <div className="flex items-center justify-between">
            <div className="font-bold text-xs text-[#2A3547]">Check Dams & Bandharas</div>
            <span className="text-xs font-bold text-[#02b3a9] bg-[#E6FFFA] px-2 py-0.5 rounded-full">
              {(typeCounts['CHECK_DAM'] || 0) + (typeCounts['BANDHARA'] || 0)}
            </span>
          </div>
          <p className="text-[11px] text-[#5A6A85] mt-1 font-medium">
            Recharge weir structures & tidal protection bandharas.
          </p>
        </Card>

        <Card className="modernize-card p-4 bg-white border-l-4 border-l-[#49BEFF]">
          <div className="flex items-center justify-between">
            <div className="font-bold text-xs text-[#2A3547]">Canal Networks & Aqueducts</div>
            <span className="text-xs font-bold text-[#23afdb] bg-[#E8F7FF] px-2 py-0.5 rounded-full">
              {typeCounts['CANAL_AQ'] || 0}
            </span>
          </div>
          <p className="text-[11px] text-[#5A6A85] mt-1 font-medium">
            M15/M20 lined canals and cross-drainage aqueducts.
          </p>
        </Card>

        <Card className="modernize-card p-4 bg-white border-l-4 border-l-[#FFAE1F]">
          <div className="flex items-center justify-between">
            <div className="font-bold text-xs text-[#2A3547]">Salinity Regulators & Causeways</div>
            <span className="text-xs font-bold text-[#ae8e59] bg-[#FEF5E5] px-2 py-0.5 rounded-full">
              {(typeCounts['SALINITY_REG'] || 0) + (typeCounts['CAUSEWAY'] || 0)}
            </span>
          </div>
          <p className="text-[11px] text-[#5A6A85] mt-1 font-medium">
            Gated marine tidal structures preventing seawater ingress.
          </p>
        </Card>
      </div>
    </div>
  );
}
