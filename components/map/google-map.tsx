'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { LocateFixed, Maximize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate, formatSiteLocation, formatSiteStatus } from '@/lib/format';
import { accuracyLabel, collectBestDevicePosition, DeviceLocationError, formatAccuracy } from '@/lib/client-geolocation';
import { loadGoogleMaps } from '@/lib/google-maps';
import type { MapSiteItem } from './site-map-view';

const DEFAULT_CENTER = { lat: 22.4707, lng: 70.0577 };

function validCoordinate(site: MapSiteItem): site is MapSiteItem & { latitude: number; longitude: number } {
  return site.latitude !== null && site.longitude !== null
    && Number.isFinite(site.latitude) && Number.isFinite(site.longitude)
    && site.latitude >= -90 && site.latitude <= 90
    && site.longitude >= -180 && site.longitude <= 180;
}

function markerContent(site: MapSiteItem, selected: boolean) {
  const marker = document.createElement('div');
  marker.style.width = selected ? '22px' : '16px';
  marker.style.height = selected ? '22px' : '16px';
  marker.style.border = `${selected ? 4 : 2}px solid ${site.open_issues_count > 0 ? '#EA580C' : '#FFFFFF'}`;
  marker.style.borderRadius = '999px';
  marker.style.background = selected ? '#5D87FF' : site.open_issues_count > 0 ? '#FA896B' : '#60A5FA';
  marker.style.boxShadow = '0 2px 8px rgba(15,23,42,.4)';
  marker.title = site.site_name;
  return marker;
}

function infoContent(site: MapSiteItem) {
  const wrapper = document.createElement('div');
  wrapper.className = 'min-w-[220px] space-y-2 text-xs';
  const title = document.createElement('div');
  const code = document.createElement('div');
  code.className = 'font-mono text-[11px] font-bold text-blue-700';
  code.textContent = site.site_code;
  const name = document.createElement('div');
  name.className = 'font-bold text-slate-900';
  name.textContent = site.site_name;
  title.append(code, name);
  wrapper.append(title);

  const details = document.createElement('div');
  details.className = 'space-y-1 text-slate-600';
  const rows = [
    ['Location', formatSiteLocation(site)],
    ['Village / City / Town', site.village || '—'],
    ['Taluka', site.taluka || '—'],
    ['District / State', `${site.district || '—'}, ${site.state || '—'}`],
    ['Pincode', site.pincode || '—'],
    ['Status', formatSiteStatus(site.status)],
    ['Open issues', String(site.open_issues_count)],
    ['Last inspection', formatDate(site.last_inspection_date)],
  ];
  rows.forEach(([label, value]) => {
    const row = document.createElement('div');
    const strong = document.createElement('strong');
    strong.textContent = `${label}: `;
    row.append(strong, document.createTextNode(value));
    details.append(row);
  });
  wrapper.append(details);

  const link = document.createElement('a');
  link.href = `/sites/${site.id}`;
  link.textContent = 'View Site Profile';
  link.className = 'block rounded bg-blue-700 px-2 py-1.5 text-center text-xs font-semibold text-white';
  wrapper.append(link);
  return wrapper;
}

function locateMarkerContent() {
  const marker = document.createElement('div');
  marker.style.width = '16px';
  marker.style.height = '16px';
  marker.style.border = '3px solid white';
  marker.style.borderRadius = '999px';
  marker.style.background = '#7C3AED';
  marker.style.boxShadow = '0 2px 8px rgba(15,23,42,.4)';
  return marker;
}

export function GoogleMap({ sites, selectedSiteId, onSelectSite }: { sites: MapSiteItem[]; selectedSiteId: string | null; onSelectSite: (id: string) => void }) {
  const mapElementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const onSelectSiteRef = useRef(onSelectSite);
  const locationMarkerRef = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [located, setLocated] = useState<{ latitude: number; longitude: number; accuracy: number | null } | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mappedSites = useMemo(() => sites.filter(validCoordinate), [sites]);

  useEffect(() => {
    onSelectSiteRef.current = onSelectSite;
  }, [onSelectSite]);

  useEffect(() => {
    let cancelled = false;
    const markers: google.maps.marker.AdvancedMarkerElement[] = [];

    const initialize = async () => {
      try {
        const { Map, AdvancedMarkerElement, InfoWindow } = await loadGoogleMaps();
        if (cancelled || !mapElementRef.current) return;

        const map = new Map(mapElementRef.current, {
          center: DEFAULT_CENTER,
          zoom: 9,
          mapId: 'DEMO_MAP_ID',
          mapTypeControl: true,
          streetViewControl: false,
          fullscreenControl: true,
        });
        mapRef.current = map;
        const infoWindow = new InfoWindow();

        if (mappedSites.length > 1) {
          const bounds = new google.maps.LatLngBounds();
          mappedSites.forEach((site) => bounds.extend({ lat: site.latitude, lng: site.longitude }));
          map.fitBounds(bounds, 32);
        } else if (mappedSites.length === 1) {
          map.setCenter({ lat: mappedSites[0].latitude, lng: mappedSites[0].longitude });
          map.setZoom(13);
        }

        mappedSites.forEach((site) => {
          const marker = new AdvancedMarkerElement({
            map,
            position: { lat: site.latitude, lng: site.longitude },
            title: site.site_name,
            content: markerContent(site, site.id === selectedSiteId),
          });
          marker.addListener('click', () => {
            onSelectSiteRef.current(site.id);
            infoWindow.setContent(infoContent(site));
            infoWindow.open({ map, anchor: marker });
          });
          markers.push(marker);
        });
      } catch (initializationError) {
        if (!cancelled) setError(initializationError instanceof Error ? initializationError.message : 'Google Maps could not be loaded.');
      }
    };

    void initialize();
    return () => {
      cancelled = true;
      markers.forEach((marker) => { marker.map = null; });
      mapRef.current = null;
    };
  }, [mappedSites, selectedSiteId]);

  const fitSites = () => {
    const map = mapRef.current;
    if (!map || mappedSites.length === 0) return;
    if (mappedSites.length === 1) {
      map.setCenter({ lat: mappedSites[0].latitude, lng: mappedSites[0].longitude });
      map.setZoom(14);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    mappedSites.forEach((site) => bounds.extend({ lat: site.latitude, lng: site.longitude }));
    map.fitBounds(bounds, 32);
  };

  const locateMe = async () => {
    setLocating(true);
    setError(null);
    try {
      const position = await collectBestDevicePosition({ maxWaitMs: 15000, targetAccuracyM: 75 });
      setLocated({ latitude: position.latitude, longitude: position.longitude, accuracy: position.accuracy });
      const map = mapRef.current;
      if (map) {
        map.setCenter({ lat: position.latitude, lng: position.longitude });
        map.setZoom(15);
        const { AdvancedMarkerElement } = await loadGoogleMaps();
        if (locationMarkerRef.current) locationMarkerRef.current.map = null;
        locationMarkerRef.current = new AdvancedMarkerElement({
          map,
          position: { lat: position.latitude, lng: position.longitude },
          title: `Your current device location${position.accuracy ? ` (${formatAccuracy(position.accuracy)})` : ''}`,
          content: locateMarkerContent(),
        });
      }
      if (accuracyLabel(position.accuracy) === 'poor') setError(`Current location accuracy is low (${formatAccuracy(position.accuracy)}).`);
    } catch (locationError) {
      const code = locationError instanceof DeviceLocationError ? locationError.code : 0;
      setError(code === 1 ? 'Location permission was denied.' : 'Unable to detect your current location.');
    } finally {
      setLocating(false);
    }
  };

  return (
    <div className="relative h-[560px] w-full">
      {error && <div className="absolute left-3 top-3 z-10 max-w-xs rounded bg-red-50 px-2 py-1 text-[11px] text-red-700 shadow">{error}</div>}
      <div className="absolute right-3 top-3 z-10 flex flex-col items-end gap-2">
        <div className="flex gap-2 rounded-lg bg-white/95 p-1.5 shadow-md">
          <Button type="button" size="sm" variant="outline" onClick={fitSites} className="h-8 text-xs"><Maximize2 className="mr-1.5 h-3.5 w-3.5" /> Fit Sites</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => void locateMe()} disabled={locating} className="h-8 text-xs"><LocateFixed className="mr-1.5 h-3.5 w-3.5" /> {locating ? 'Locating...' : 'Locate Me'}</Button>
        </div>
        {located && <div className="rounded bg-white/95 px-2 py-1 text-[11px] text-slate-600 shadow">Device location{located.accuracy !== null ? ` · accuracy ${formatAccuracy(located.accuracy)}` : ''}</div>}
      </div>
      <div ref={mapElementRef} className="h-full w-full bg-slate-100" />
    </div>
  );
}
