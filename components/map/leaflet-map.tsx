'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import type { LatLngBoundsExpression, LatLngExpression } from 'leaflet';
import { LocateFixed, Maximize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate, formatSiteLocation, formatSiteStatus } from '@/lib/format';
import { accuracyLabel, collectBestDevicePosition, DeviceLocationError, formatAccuracy } from '@/lib/client-geolocation';
import type { MapSiteItem } from './site-map-view';

const DEFAULT_CENTER: LatLngExpression = [22.4707, 70.0577];

function validCoordinate(site: MapSiteItem): site is MapSiteItem & { latitude: number; longitude: number } {
  return site.latitude !== null && site.longitude !== null
    && Number.isFinite(site.latitude) && Number.isFinite(site.longitude)
    && site.latitude >= -90 && site.latitude <= 90
    && site.longitude >= -180 && site.longitude <= 180;
}

function boundsForSites(sites: Array<MapSiteItem & { latitude: number; longitude: number }>): LatLngBoundsExpression {
  return sites.map((site) => [site.latitude, site.longitude] as [number, number]);
}

function MapViewport({ sites, selectedSiteId, locateRequest }: { sites: MapSiteItem[]; selectedSiteId: string | null; locateRequest: [number, number] | null }) {
  const map = useMap();
  const mappedSites = useMemo(() => sites.filter(validCoordinate), [sites]);

  useEffect(() => {
    if (mappedSites.length > 1) map.fitBounds(boundsForSites(mappedSites), { padding: [32, 32] });
    else if (mappedSites.length === 1) map.setView([mappedSites[0].latitude, mappedSites[0].longitude], 13);
    else map.setView(DEFAULT_CENTER, 9);
  }, [map, mappedSites]);

  useEffect(() => {
    const selected = mappedSites.find((site) => site.id === selectedSiteId);
    if (selected) map.setView([selected.latitude, selected.longitude], Math.max(map.getZoom(), 14));
  }, [map, mappedSites, selectedSiteId]);

  useEffect(() => {
    if (locateRequest) map.setView(locateRequest, 15);
  }, [locateRequest, map]);

  return null;
}

function MapControls({ sites, onLocated }: { sites: MapSiteItem[]; onLocated: (coordinates: [number, number], accuracy: number | null) => void }) {
  const map = useMap();
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fitVisibleSites = () => {
    const mappedSites = sites.filter(validCoordinate);
    if (mappedSites.length > 1) map.fitBounds(boundsForSites(mappedSites), { padding: [32, 32] });
    else if (mappedSites.length === 1) map.setView([mappedSites[0].latitude, mappedSites[0].longitude], 14);
  };

  const locateMe = async () => {
    setLocating(true);
    setError(null);
    try {
      const position = await collectBestDevicePosition({ maxWaitMs: 15000, targetAccuracyM: 75 });
      onLocated([position.latitude, position.longitude], position.accuracy);
      if (accuracyLabel(position.accuracy) === 'poor') setError(`Current location accuracy is low (${formatAccuracy(position.accuracy)}).`);
    } catch (error) {
      const code = error instanceof DeviceLocationError ? error.code : 0;
      setError(code === 1 ? 'Location permission was denied.' : 'Unable to detect your current location.');
    } finally {
      setLocating(false);
    }
  };

  return (
    <div className="absolute right-3 top-3 z-[1000] flex flex-col items-end gap-2">
      <div className="flex gap-2 rounded-lg bg-white/95 p-1.5 shadow-md">
        <Button type="button" size="sm" variant="outline" onClick={fitVisibleSites} className="h-8 text-xs"><Maximize2 className="mr-1.5 h-3.5 w-3.5" /> Fit Sites</Button>
        <Button type="button" size="sm" variant="outline" onClick={locateMe} disabled={locating} className="h-8 text-xs"><LocateFixed className="mr-1.5 h-3.5 w-3.5" /> {locating ? 'Locating...' : 'Locate Me'}</Button>
      </div>
      {error && <div className="rounded bg-red-50 px-2 py-1 text-[11px] text-red-700 shadow">{error}</div>}
    </div>
  );
}

export function LeafletMap({ sites, selectedSiteId, onSelectSite }: { sites: MapSiteItem[]; selectedSiteId: string | null; onSelectSite: (id: string) => void }) {
  const [located, setLocated] = useState<{ coordinates: [number, number]; accuracy: number | null } | null>(null);
  const mappedSites = sites.filter(validCoordinate);

  return (
    <div className="relative h-[560px] w-full">
      <MapContainer center={DEFAULT_CENTER} zoom={9} scrollWheelZoom className="h-full w-full">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <MapViewport sites={sites} selectedSiteId={selectedSiteId} locateRequest={located?.coordinates || null} />
        <MapControls sites={sites} onLocated={(coordinates, accuracy) => setLocated({ coordinates, accuracy })} />
        {mappedSites.map((site) => <CircleMarker key={site.id} center={[site.latitude, site.longitude]} radius={site.id === selectedSiteId ? 11 : 8} pathOptions={{ color: site.id === selectedSiteId ? '#1D4ED8' : site.open_issues_count > 0 ? '#EA580C' : '#2563EB', fillColor: site.id === selectedSiteId ? '#5D87FF' : site.open_issues_count > 0 ? '#FA896B' : '#60A5FA', fillOpacity: 0.9, weight: site.id === selectedSiteId ? 4 : 2 }} eventHandlers={{ click: () => onSelectSite(site.id) }}>
          <Popup>
            <div className="min-w-[220px] space-y-2 text-xs">
              <div><div className="font-mono text-[11px] font-bold text-blue-700">{site.site_code}</div><div className="font-bold text-slate-900">{site.site_name}</div></div>
              <div className="space-y-1 text-slate-600"><div><strong>Location:</strong> {formatSiteLocation(site)}</div><div><strong>Village / City / Town:</strong> {site.village || '—'}</div><div><strong>Taluka:</strong> {site.taluka || '—'}</div><div><strong>District / State:</strong> {site.district || '—'}, {site.state || '—'}</div><div><strong>Pincode:</strong> {site.pincode || '—'}</div><div><strong>Status:</strong> {formatSiteStatus(site.status)}</div><div><strong>Open issues:</strong> {site.open_issues_count}</div><div><strong>Last inspection:</strong> {formatDate(site.last_inspection_date)}</div></div>
              <Button asChild size="sm" className="h-7 w-full bg-blue-700 text-xs text-white hover:bg-blue-800"><Link href={`/sites/${site.id}`}>View Site Profile</Link></Button>
            </div>
          </Popup>
        </CircleMarker>)}
        {located && <CircleMarker center={located.coordinates} radius={7} pathOptions={{ color: '#7C3AED', fillColor: '#A78BFA', fillOpacity: 0.9, weight: 3 }}><Popup>Your current device location{located.accuracy !== null ? ` (accuracy ${formatAccuracy(located.accuracy)})` : ''}</Popup></CircleMarker>}
      </MapContainer>
    </div>
  );
}
