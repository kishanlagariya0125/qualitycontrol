'use client';

import { useEffect, useRef } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

const markerIcon = L.divIcon({
  className: 'qc-location-marker',
  html: '<span style="display:block;width:20px;height:20px;border:3px solid white;border-radius:999px;background:#5D87FF;box-shadow:0 2px 8px rgba(15,23,42,.35)"></span>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const DEFAULT_MAP_CENTER: [number, number] = [20.5937, 78.9629];

function MapCenter({ latitude, longitude }: { latitude: number | null; longitude: number | null }) {
  const map = useMap();

  useEffect(() => {
    if (latitude === null || longitude === null) return;
    map.setView([latitude, longitude], Math.max(map.getZoom(), 14));
  }, [latitude, longitude, map]);

  return null;
}

function MapClickHandler({ enabled, onChange }: { enabled: boolean; onChange: (latitude: number, longitude: number) => void }) {
  useMapEvents({
    click: (event) => {
      if (enabled) onChange(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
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
  const markerRef = useRef<L.Marker | null>(null);
  const hasCoordinates = latitude !== null && longitude !== null;

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200">
      <div className="bg-white px-3 py-2 text-[11px] text-slate-600">
        {allowClick ? 'Map preview · click the map or drag the marker to adjust the point. Review the address before confirming.' : 'Map preview · drag the marker to correct the point. The address fields will remain unchanged until you review them.'}
      </div>
      <div className="h-52 w-full">
        <MapContainer center={hasCoordinates ? [latitude, longitude] : DEFAULT_MAP_CENTER} zoom={hasCoordinates ? 14 : 5} scrollWheelZoom className="h-full w-full">
          <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <MapCenter latitude={latitude} longitude={longitude} />
          <MapClickHandler enabled={allowClick} onChange={onChange} />
          {hasCoordinates && (
            <Marker
              ref={markerRef}
              position={[latitude, longitude]}
              icon={markerIcon}
              draggable
              eventHandlers={{
                dragend: () => {
                  const position = markerRef.current?.getLatLng();
                  if (position) onChange(position.lat, position.lng);
                },
              }}
            />
          )}
        </MapContainer>
      </div>
    </div>
  );
}
