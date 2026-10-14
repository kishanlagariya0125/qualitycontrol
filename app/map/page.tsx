import React from 'react';
import { getMapSites, getSiteLocationStats } from '@/lib/queries/dashboard';
import { getSites } from '@/lib/queries/sites';
import { MapPin } from 'lucide-react';
import { SiteMapView } from '@/components/map/site-map-view';
import { requireAuth } from '@/lib/auth';

export default async function MapPage() {
  await requireAuth();
  const [mapSites, directorySites, locationStats] = await Promise.all([getMapSites(), getSites({ limit: 1000 }), getSiteLocationStats()]);
  const unmappedSiteCount = locationStats[0]?.unmapped_sites || 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-[#EAEFF4] pb-4 gap-3">
        <div>
          <div className="text-xs font-bold text-[#5D87FF] uppercase tracking-wider">
            GIS & SPATIAL INFRASTRUCTURE MONITORING
          </div>
          <h1 className="text-2xl font-extrabold text-[#2A3547] flex items-center gap-2 mt-0.5">
            <MapPin className="h-6 w-6 text-[#5D87FF]" /> Division Site Map
          </h1>
          <p className="text-xs text-[#5A6A85] mt-1 font-medium">
            Geographic spatial distribution and georeferenced civil engineering structures across Jamnagar sub-division
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold bg-white text-[#2A3547] px-3 py-1.5 rounded-xl border border-[#EAEFF4] shadow-2xs flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#13DEB9]" />
            {mapSites.length} Georeferenced Sites
          </span>
        </div>
      </div>

      {/* Main Map Explorer Component */}
      <SiteMapView sites={directorySites} mappedSiteCount={mapSites.length} unmappedSiteCount={unmappedSiteCount} />
    </div>
  );
}
