'use client';

import { useEffect, useRef, useState } from 'react';
import { loadGoogleMaps } from '@/lib/google-maps';

const DEFAULT_MAP_CENTER = { lat: 22.4707, lng: 70.0577 };

function markerContent() {
  const element = document.createElement('span');
  element.style.display = 'block';
  element.style.width = '20px';
  element.style.height = '20px';
  element.style.border = '3px solid white';
  element.style.borderRadius = '999px';
  element.style.background = '#5D87FF';
  element.style.boxShadow = '0 2px 8px rgba(15,23,42,.35)';
  return element;
}

export function LocationPicker({
  latitude,
  longitude,
  onChange,
  allowClick = false,
}: {
  latitude: number | null;
  longitude: number | null;
  onChange: (latitude: number, longitude: number) => void;
  allowClick?: boolean;
}) {
  const mapElementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);
  const onChangeRef = useRef(onChange);
  const allowClickRef = useRef(allowClick);
  const [error, setError] = useState<string | null>(null);
  const hasCoordinates = latitude !== null && longitude !== null;

  useEffect(() => {
    onChangeRef.current = onChange;
    allowClickRef.current = allowClick;
  }, [allowClick, onChange]);

  useEffect(() => {
    let cancelled = false;
    let mapClickListener: google.maps.MapsEventListener | null = null;
    let markerDragListener: google.maps.MapsEventListener | null = null;

    const initialize = async () => {
      try {
        const { Map, AdvancedMarkerElement } = await loadGoogleMaps();
        if (cancelled || !mapElementRef.current) return;

        const initialPosition = hasCoordinates ? { lat: latitude, lng: longitude } : DEFAULT_MAP_CENTER;
        const map = new Map(mapElementRef.current, {
          center: initialPosition,
          zoom: hasCoordinates ? 16 : 12,
          mapId: 'DEMO_MAP_ID',
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });
        mapRef.current = map;

        mapClickListener = map.addListener('click', (event: google.maps.MapMouseEvent) => {
          if (allowClickRef.current && event.latLng) {
            const point = event.latLng.toJSON();
            onChangeRef.current(point.lat, point.lng);
          }
        });

        if (hasCoordinates) {
          const marker = new AdvancedMarkerElement({
            map,
            position: initialPosition,
            title: 'Selected location',
            content: markerContent(),
            gmpDraggable: true,
          });
          markerRef.current = marker;
          markerDragListener = marker.addListener('dragend', () => {
            const point = marker.position && 'toJSON' in marker.position ? marker.position.toJSON() : marker.position;
            if (point) onChangeRef.current(point.lat, point.lng);
          });
        }
      } catch (initializationError) {
        if (!cancelled) setError(initializationError instanceof Error ? initializationError.message : 'Google Maps could not be loaded.');
      }
    };

    void initialize();
    return () => {
      cancelled = true;
      mapClickListener?.remove();
      markerDragListener?.remove();
      if (markerRef.current) markerRef.current.map = null;
      markerRef.current = null;
      mapRef.current = null;
    };
  }, [hasCoordinates, latitude, longitude]);

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200">
      <div className="bg-white px-3 py-2 text-[11px] text-slate-600">
        {allowClick ? 'Google Map preview · click the map or drag the marker to adjust the point. Review the address before confirming.' : 'Google Map preview · drag the marker to correct the point. The address fields will remain unchanged until you review them.'}
      </div>
      {error ? (
        <div className="flex h-52 items-center justify-center bg-slate-100 px-4 text-center text-xs text-red-700">{error}</div>
      ) : (
        <div ref={mapElementRef} className="h-52 w-full bg-slate-100" />
      )}
    </div>
  );
}
