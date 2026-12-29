'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { LocateFixed, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { LocationSource } from '@/lib/types';
import { reverseGeocode, type LocationLookup } from '@/lib/google-maps';
import { GooglePlaceSearch } from '@/components/location/google-place-search';
import { accuracyLabel, collectBestDevicePosition, DeviceLocationError, formatAccuracy } from '@/lib/client-geolocation';

const LocationPicker = dynamic(() => import('./location-picker').then((module) => module.LocationPicker), { ssr: false });

interface LocationEditorProps {
  initial?: Partial<LocationLookup> & {
    locationSource?: LocationSource | null;
    gpsAccuracyM?: number | null;
  };
}

interface LocationState {
  village: string;
  taluka: string;
  district: string;
  state: string;
  pincode: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  locationSource: LocationSource;
  gpsAccuracyM: number | null;
  locationConfirmed: boolean;
}

function initialState(initial: LocationEditorProps['initial']): LocationState {
  return {
    village: initial?.village || '',
    taluka: initial?.taluka || '',
    district: initial?.district || 'Jamnagar',
    state: initial?.state || 'Gujarat',
    pincode: initial?.pincode || '',
    address: initial?.address || '',
    latitude: initial?.latitude ?? null,
    longitude: initial?.longitude ?? null,
    locationSource: initial?.locationSource || 'MANUAL',
    gpsAccuracyM: initial?.gpsAccuracyM ?? null,
    locationConfirmed: initial?.latitude != null && initial?.longitude != null,
  };
}

function applyLookup(previous: LocationState, lookup: LocationLookup, source: LocationSource, accuracy?: number | null): LocationState {
  return {
    ...previous,
    village: lookup.village || previous.village,
    taluka: lookup.taluka || previous.taluka,
    district: lookup.district || previous.district,
    state: lookup.state || previous.state,
    pincode: lookup.pincode || previous.pincode,
    address: lookup.address || previous.address,
    latitude: lookup.latitude ?? previous.latitude,
    longitude: lookup.longitude ?? previous.longitude,
    locationSource: source,
    gpsAccuracyM: source === 'CURRENT_LOCATION' ? accuracy ?? previous.gpsAccuracyM : null,
    locationConfirmed: false,
  };
}

export function LocationEditor({ initial }: LocationEditorProps) {
  const [location, setLocation] = useState(() => initialState(initial));
  const [detecting, setDetecting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const updateField = (field: keyof LocationState, value: string) => {
    setLocation((previous) => ({ ...previous, [field]: value }));
  };

  const getCurrentLocation = async () => {
    setDetecting(true);
    setMessage({ type: 'info', text: 'Detecting your current location and waiting briefly for the best available fix...' });

    try {
      const position = await collectBestDevicePosition({
        maxWaitMs: 25000,
        targetAccuracyM: 50,
        onProgress: (progress) => {
          setLocation((previous) => ({
            ...previous,
            latitude: progress.latitude,
            longitude: progress.longitude,
            locationSource: 'CURRENT_LOCATION',
            gpsAccuracyM: progress.accuracy,
            locationConfirmed: false,
          }));
          setMessage({ type: 'info', text: `Location fix received (${formatAccuracy(progress.accuracy)}). Looking for a better reading...` });
        },
      });

      const coordinates: LocationLookup = {
        village: null,
        taluka: null,
        district: null,
        state: null,
        pincode: null,
        address: null,
        latitude: position.latitude,
        longitude: position.longitude,
      };
      setLocation((previous) => ({ ...applyLookup(previous, coordinates, 'CURRENT_LOCATION', position.accuracy), locationConfirmed: false }));

      let reverseLookup: LocationLookup | null = null;
      try {
        reverseLookup = await reverseGeocode(position.latitude, position.longitude);
        setLocation((previous) => ({ ...applyLookup(previous, reverseLookup as LocationLookup, 'CURRENT_LOCATION', position.accuracy), locationConfirmed: false }));
      } catch {
        setMessage({ type: 'info', text: `Coordinates detected (${formatAccuracy(position.accuracy)}), but Google address lookup failed. Please review or enter the address manually.` });
      }

      const quality = accuracyLabel(position.accuracy);
      if (quality === 'poor') {
        setMessage({ type: 'info', text: `Location detected, but accuracy is too low (${formatAccuracy(position.accuracy)}). Please retry, search the location, or adjust the marker manually.` });
      } else if (reverseLookup) {
        setMessage({ type: 'success', text: `Location found (${formatAccuracy(position.accuracy)}) - please review before saving.` });
      }
    } catch (error) {
      const code = error instanceof DeviceLocationError ? error.code : 0;
      const errorMessage = code === 1
        ? 'Location permission was denied. Please allow location access or search the location manually.'
        : code === 3
          ? 'Location detection timed out. Please retry or search the location manually.'
          : 'Your device could not provide a location. Please enable location services or search the location manually.';
      setMessage({ type: 'error', text: errorMessage });
    } finally {
      setDetecting(false);
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-blue-100 bg-blue-50/40 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1.5">
          <Label htmlFor="locationSearch" className="text-xs font-semibold text-slate-700">Search Location with Google Places</Label>
          <GooglePlaceSearch
            placeholder="Search village, town, city or address..."
            onSelect={(result) => {
              setLocation((previous) => applyLookup(previous, result, 'SEARCH'));
              setMessage({ type: 'success', text: 'Location selected. Review the fields before saving.' });
            }}
          />
        </div>
        <Button type="button" onClick={getCurrentLocation} disabled={detecting} className="bg-blue-700 text-xs text-white hover:bg-blue-800">
          {detecting ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="mr-1.5 h-3.5 w-3.5" />}
          {detecting ? 'Detecting...' : 'Get Current Location'}
        </Button>
      </div>

      {message && (
        <div className={`flex items-start gap-2 rounded-lg border p-2 text-xs ${message.type === 'error' ? 'border-red-200 bg-red-50 text-red-800' : message.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-blue-200 bg-blue-50 text-blue-800'}`}>
          {message.type === 'error' ? <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="space-y-1.5"><Label htmlFor="village" className="text-xs font-medium text-slate-700">Village / City / Town</Label><Input id="village" name="village" value={location.village} onChange={(event) => updateField('village', event.target.value)} className="bg-white text-xs" /></div>
        <div className="space-y-1.5"><Label htmlFor="taluka" className="text-xs font-medium text-slate-700">Taluka</Label><Input id="taluka" name="taluka" value={location.taluka} onChange={(event) => updateField('taluka', event.target.value)} className="bg-white text-xs" /></div>
        <div className="space-y-1.5"><Label htmlFor="district" className="text-xs font-medium text-slate-700">District</Label><Input id="district" name="district" value={location.district} onChange={(event) => updateField('district', event.target.value)} className="bg-white text-xs" /></div>
        <div className="space-y-1.5"><Label htmlFor="state" className="text-xs font-medium text-slate-700">State</Label><Input id="state" name="state" value={location.state} onChange={(event) => updateField('state', event.target.value)} className="bg-white text-xs" /></div>
        <div className="space-y-1.5"><Label htmlFor="pincode" className="text-xs font-medium text-slate-700">Pincode</Label><Input id="pincode" name="pincode" value={location.pincode} onChange={(event) => updateField('pincode', event.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" maxLength={6} placeholder="6 digits" className="bg-white text-xs" /></div>
        <div className="space-y-1.5 sm:col-span-3"><Label htmlFor="address" className="text-xs font-medium text-slate-700">Full Address</Label><Input id="address" name="address" value={location.address} onChange={(event) => updateField('address', event.target.value)} placeholder="Full site address" className="bg-white text-xs" /></div>
      </div>

      <input type="hidden" name="latitude" value={location.latitude ?? ''} />
      <input type="hidden" name="longitude" value={location.longitude ?? ''} />
      <input type="hidden" name="locationSource" value={location.locationSource} />
      <input type="hidden" name="gpsAccuracyM" value={location.gpsAccuracyM ?? ''} />

      <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="font-semibold text-slate-800">{location.latitude !== null && location.longitude !== null ? 'Location selected - please review before saving' : 'Location not yet detected'}</div>
          <div className="text-slate-500">{location.latitude !== null && location.longitude !== null ? `Coordinates: ${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}` : 'Search or use current location to place this site on Google Maps.'}</div>
        </div>
        {location.gpsAccuracyM !== null && <div className={`font-medium ${accuracyLabel(location.gpsAccuracyM) === 'poor' ? 'text-amber-700' : 'text-slate-600'}`}>Location accuracy: {formatAccuracy(location.gpsAccuracyM)}</div>}
      </div>

      <input type="hidden" name="locationConfirmed" value={location.locationConfirmed ? 'true' : 'false'} />
      {location.latitude !== null && location.longitude !== null && (
        <label className="flex items-start gap-2 rounded-lg border border-blue-100 bg-white p-3 text-xs text-slate-700">
          <input type="checkbox" checked={location.locationConfirmed} onChange={(event) => setLocation((previous) => ({ ...previous, locationConfirmed: event.target.checked }))} className="mt-0.5 accent-blue-700" />
          <span>I reviewed the selected location, address fields, coordinates, and accuracy before saving.</span>
        </label>
      )}

      <LocationPicker
        latitude={location.latitude}
        longitude={location.longitude}
        allowClick
        onChange={(latitude, longitude) => {
          setLocation((previous) => ({ ...previous, latitude, longitude, locationSource: 'MANUAL', gpsAccuracyM: null, locationConfirmed: false }));
          setMessage({ type: 'info', text: 'Google Map position selected. Looking up the address...' });
          void reverseGeocode(latitude, longitude).then((lookup) => {
            setLocation((previous) => ({ ...applyLookup(previous, lookup, 'MANUAL'), locationConfirmed: false }));
            setMessage({ type: 'success', text: 'Map position selected. Review the address and confirm it before saving.' });
          }).catch(() => {
            setMessage({ type: 'info', text: 'Map position selected. Please enter or review the address fields before saving.' });
          });
        }}
      />
    </div>
  );
}
