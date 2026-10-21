'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { Camera, CheckCircle2, MapPin, RefreshCw, Search, Upload, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { collectBestDevicePosition, DeviceLocationError, accuracyLabel, formatAccuracy } from '@/lib/client-geolocation';
import { uploadPhotoAction } from '@/app/actions/photos';
import { formatPhotoCategory } from '@/lib/format';
import { photoCategories } from '@/lib/validations';
import type { PhotoLocationSource } from '@/lib/types';
import type { LocationLookup } from '@/lib/geocoding';

const LocationPicker = dynamic(() => import('@/components/location/location-picker').then((module) => module.LocationPicker), { ssr: false });

interface PhotoUploadFormProps {
  siteId: string;
  visitId: string;
  visit: {
    site_name: string;
    visit_number: number;
  };
  onSuccess: () => void;
}

interface PhotoLocationState extends LocationLookup {
  accuracy: number | null;
  source: PhotoLocationSource;
  confirmed: boolean;
}

function emptyLocation(): PhotoLocationState {
  return {
    village: null,
    taluka: null,
    district: null,
    state: null,
    pincode: null,
    address: null,
    latitude: null,
    longitude: null,
    accuracy: null,
    source: 'UNAVAILABLE',
    confirmed: false,
  };
}

function sourceLabel(source: PhotoLocationSource) {
  switch (source) {
    case 'CURRENT_LOCATION': return 'Current location';
    case 'SEARCH': return 'Search';
    case 'MAP_ADJUSTED': return 'Map adjusted';
    case 'UNAVAILABLE': return 'Unavailable';
    default: return 'Legacy';
  }
}

function locationSummary(location: PhotoLocationState) {
  const parts = [location.village, location.taluka, location.district, location.state].filter(Boolean);
  const locality = parts.join(', ');
  if (locality && location.pincode) return `${locality} - ${location.pincode}`;
  return locality || location.pincode || location.address || 'Address unavailable';
}

export function PhotoUploadForm({ siteId, visitId, visit, onSuccess }: PhotoUploadFormProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const locationRequestRef = useRef(0);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [location, setLocation] = useState<PhotoLocationState>(emptyLocation);
  const [locationMessage, setLocationMessage] = useState('Select a photo to detect its device location.');
  const [detecting, setDetecting] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<Array<LocationLookup & { id: string }>>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => () => {
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
  }, []);

  const applyLookup = (lookup: LocationLookup, source: PhotoLocationSource, accuracy: number | null = null) => {
    setLocation({ ...lookup, accuracy, source, confirmed: false });
  };

  const detectLocation = async () => {
    const requestId = locationRequestRef.current + 1;
    locationRequestRef.current = requestId;
    setDetecting(true);
    setLocation((previous) => ({ ...previous, source: 'CURRENT_LOCATION', confirmed: false }));
    setLocationMessage('Requesting the best available device location…');

    try {
      const position = await collectBestDevicePosition({
        maxWaitMs: 25000,
        targetAccuracyM: 50,
        onProgress: (progress) => {
          if (requestId !== locationRequestRef.current) return;
          setLocation((previous) => ({
            ...previous,
            latitude: progress.latitude,
            longitude: progress.longitude,
            accuracy: progress.accuracy,
            source: 'CURRENT_LOCATION',
            confirmed: false,
          }));
          setLocationMessage(`Location reading received (${formatAccuracy(progress.accuracy)}). Looking for a better fix…`);
        },
      });
      if (requestId !== locationRequestRef.current) return;

      let lookup: LocationLookup = {
        village: null,
        taluka: null,
        district: null,
        state: null,
        pincode: null,
        address: null,
        latitude: position.latitude,
        longitude: position.longitude,
      };
      try {
        const response = await fetch(`/api/geocode/reverse?lat=${position.latitude}&lon=${position.longitude}`);
        if (response.ok) {
          const body = await response.json() as { result?: LocationLookup };
          if (body.result) lookup = { ...body.result, latitude: position.latitude, longitude: position.longitude };
        }
      } catch {
        // Coordinates remain usable even if the address provider is temporarily unavailable.
      }

      applyLookup(lookup, 'CURRENT_LOCATION', position.accuracy);
      if (accuracyLabel(position.accuracy) === 'poor') {
        setLocationMessage(`Location accuracy is too low (${formatAccuracy(position.accuracy)}). Retry, search, adjust the map, or continue without location.`);
      } else {
        setLocationMessage(`Location detected (${formatAccuracy(position.accuracy)}). Review it before using it.`);
      }
    } catch (error) {
      const message = error instanceof DeviceLocationError ? error.message : 'Unable to detect your current location.';
      setLocation(emptyLocation());
      setLocationMessage(`${message} You can retry, search, adjust the map, or continue without location.`);
    } finally {
      if (requestId === locationRequestRef.current) setDetecting(false);
    }
  };

  const handleFile = (nextFile: File | undefined) => {
    if (!nextFile) return;
    if (nextFile.type && !['image/jpeg', 'image/png', 'image/webp'].includes(nextFile.type)) {
      toast.error('Please select a JPEG, PNG, or WEBP image.');
      return;
    }
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const nextUrl = URL.createObjectURL(nextFile);
    objectUrlRef.current = nextUrl;
    setFile(nextFile);
    setPreviewUrl(nextUrl);
    setSearchResults([]);
    setSearchOpen(false);
    setMapOpen(false);
    setLocation(emptyLocation());
    void detectLocation();
  };

  const handleSearch = async () => {
    if (searchQuery.trim().length < 3) {
      setLocationMessage('Enter at least 3 characters to search for a village, address, taluka, district, or pincode.');
      return;
    }
    setSearching(true);
    setSearchResults([]);
    try {
      const response = await fetch(`/api/geocode/search?q=${encodeURIComponent(searchQuery.trim())}`);
      const body = await response.json() as { results?: Array<LocationLookup & { id: string }>; error?: string };
      if (!response.ok) throw new Error(body.error || 'Location search is unavailable.');
      setSearchResults(body.results || []);
      setLocationMessage(body.results?.length ? 'Select a result to use its coordinates.' : 'No location results found. Try a more specific search.');
    } catch (error) {
      setLocationMessage(error instanceof Error ? error.message : 'Location search is temporarily unavailable.');
    } finally {
      setSearching(false);
    }
  };

  const refreshAddress = async () => {
    if (location.latitude === null || location.longitude === null) return;
    setSearching(true);
    try {
      const response = await fetch(`/api/geocode/reverse?lat=${location.latitude}&lon=${location.longitude}`);
      const body = await response.json() as { result?: LocationLookup; error?: string };
      if (!response.ok || !body.result) throw new Error(body.error || 'Address lookup is unavailable.');
      applyLookup({ ...body.result, latitude: location.latitude, longitude: location.longitude }, location.source, location.accuracy);
      setLocationMessage('Address refreshed from the selected coordinates. Review and confirm it before uploading.');
    } catch (error) {
      setLocationMessage(error instanceof Error ? error.message : 'Address lookup is temporarily unavailable.');
    } finally {
      setSearching(false);
    }
  };

  const handleMapChange = (latitude: number, longitude: number) => {
    setLocation((previous) => ({
      ...previous,
      latitude,
      longitude,
      source: 'MAP_ADJUSTED',
      accuracy: null,
      confirmed: false,
    }));
    setLocationMessage('Coordinates changed. Address fields remain unchanged until you refresh and review the address.');
  };

  const confirmLocation = () => {
    if (location.source === 'UNAVAILABLE') {
      setLocation((previous) => ({ ...previous, confirmed: true }));
      setLocationMessage('You chose to continue without location. The photo stamp will show that location was unavailable.');
      return;
    }
    if (location.latitude === null || location.longitude === null) {
      setLocationMessage('Select a valid location before confirming.');
      return;
    }
    if (accuracyLabel(location.accuracy) === 'poor' && location.source === 'CURRENT_LOCATION') {
      setLocationMessage('This GPS reading is too inaccurate. Retry, search, adjust the map, or continue without location.');
      return;
    }
    setLocation((previous) => ({ ...previous, confirmed: true }));
    setLocationMessage('Location confirmed. You can upload the photo.');
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file || !location.confirmed) return;
    setUploading(true);
    try {
      const formData = new FormData(event.currentTarget);
      formData.append('file', file, file.name);
      const response = await uploadPhotoAction(siteId, visitId, null, formData);
      if (response?.error) toast.error(response.error);
      else {
        toast.success('Original and geo-stamped photos uploaded.');
        if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
        setFile(null);
        setPreviewUrl(null);
        setLocation(emptyLocation());
        setSearchResults([]);
        setSearchOpen(false);
        setMapOpen(false);
        onSuccess();
      }
    } catch {
      toast.error('Photo upload failed. Please retry.');
    } finally {
      setUploading(false);
    }
  };

  const poorAccuracy = accuracyLabel(location.accuracy) === 'poor' && location.source === 'CURRENT_LOCATION';
  const canUseLocation = location.source === 'UNAVAILABLE'
    ? true
    : location.latitude !== null && location.longitude !== null && !poorAccuracy;

  return (
    <form onSubmit={handleSubmit} className="space-y-3 text-xs">
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="outline" className="h-11 text-xs" onClick={() => fileInputRef.current?.click()}>
          <Camera className="mr-1.5 h-4 w-4" /> Take Photo
        </Button>
        <Button type="button" variant="outline" className="h-11 text-xs" onClick={() => galleryInputRef.current?.click()}>
          <Upload className="mr-1.5 h-4 w-4" /> Choose from Gallery
        </Button>
      </div>
      <input ref={fileInputRef} className="hidden" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(event) => handleFile(event.target.files?.[0])} />
      <input ref={galleryInputRef} className="hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => handleFile(event.target.files?.[0])} />

      {file && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
          <div className="flex items-center gap-2">
            {previewUrl && <Image src={previewUrl} alt="Selected inspection preview" width={64} height={64} unoptimized className="h-16 w-16 rounded object-cover" />}
            <div className="min-w-0">
              <div className="truncate font-semibold text-slate-800">{file.name}</div>
              <div className="text-[11px] text-slate-500">{Math.round(file.size / 1024)} KB · {visit.site_name} · Visit #{visit.visit_number}</div>
            </div>
          </div>
        </div>
      )}

      {file && (
        <div className="space-y-2 rounded-lg border border-blue-100 bg-blue-50/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="font-bold text-slate-900">Photo location</div>
            <span className="rounded bg-white px-2 py-1 text-[10px] font-semibold text-slate-600">Source: {sourceLabel(location.source)}</span>
          </div>
          <div className="flex items-start gap-2">
            {location.confirmed ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : poorAccuracy ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" /> : <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />}
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-slate-800">{locationMessage}</div>
              {location.latitude !== null && location.longitude !== null && (
                <>
                  <div className="mt-1 font-mono text-[11px] text-slate-700">GPS: {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}</div>
                  {location.accuracy !== null && <div className={`text-[11px] ${poorAccuracy ? 'font-semibold text-amber-700' : 'text-slate-600'}`}>Accuracy: {formatAccuracy(location.accuracy)}</div>}
                  <div className="mt-1 text-slate-700">{locationSummary(location)}</div>
                  {location.address && <div className="line-clamp-2 text-[11px] text-slate-500">{location.address}</div>}
                </>
              )}
            </div>
          </div>
          {location.source !== 'UNAVAILABLE' && (
            <div className="grid grid-cols-2 gap-2 border-t border-blue-100 pt-2">
              {(['village', 'taluka', 'district', 'state'] as const).map((field) => (
                <Input
                  key={field}
                  value={location[field] || ''}
                  onChange={(event) => {
                    setLocation((previous) => ({ ...previous, [field]: event.target.value, confirmed: false }));
                    setLocationMessage('Address edited. Review and confirm the updated location before uploading.');
                  }}
                  placeholder={field[0].toUpperCase() + field.slice(1)}
                  className="h-8 bg-white text-[11px]"
                />
              ))}
              <Input
                value={location.pincode || ''}
                onChange={(event) => {
                  setLocation((previous) => ({ ...previous, pincode: event.target.value, confirmed: false }));
                  setLocationMessage('Address edited. Review and confirm the updated location before uploading.');
                }}
                placeholder="Pincode"
                inputMode="numeric"
                className="h-8 bg-white text-[11px]"
              />
              <Input
                value={location.address || ''}
                onChange={(event) => {
                  setLocation((previous) => ({ ...previous, address: event.target.value, confirmed: false }));
                  setLocationMessage('Address edited. Review and confirm the updated location before uploading.');
                }}
                placeholder="Full address"
                className="h-8 bg-white text-[11px]"
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Button type="button" size="sm" variant="outline" className="text-[11px]" onClick={() => void detectLocation()} disabled={detecting}>
              <RefreshCw className={`mr-1 h-3.5 w-3.5 ${detecting ? 'animate-spin' : ''}`} /> Retry GPS
            </Button>
            <Button type="button" size="sm" variant="outline" className="text-[11px]" onClick={() => setSearchOpen((open) => !open)}>
              <Search className="mr-1 h-3.5 w-3.5" /> Search
            </Button>
            <Button type="button" size="sm" variant="outline" className="text-[11px]" onClick={() => setMapOpen((open) => !open)}>
              <MapPin className="mr-1 h-3.5 w-3.5" /> Adjust Map
            </Button>
            <Button type="button" size="sm" className="bg-blue-700 text-[11px] text-white hover:bg-blue-800" onClick={confirmLocation} disabled={!canUseLocation || detecting || searching}>
              <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Use Location
            </Button>
          </div>
          {poorAccuracy && (
            <Button type="button" variant="outline" size="sm" className="w-full border-amber-300 text-[11px] text-amber-800" onClick={() => { setLocation({ ...emptyLocation(), confirmed: true }); setLocationMessage('You chose to continue without location. The photo stamp will show that location was unavailable.'); }}>
              Continue without location
            </Button>
          )}
          {location.source === 'UNAVAILABLE' && location.confirmed && <div className="text-[11px] font-semibold text-amber-700">Location unavailable will be printed on the geo-stamp.</div>}
          {location.latitude !== null && location.longitude !== null && location.source !== 'UNAVAILABLE' && !location.address && (
            <Button type="button" variant="ghost" size="sm" className="text-[11px]" onClick={() => void refreshAddress()} disabled={searching}>Refresh address from coordinates</Button>
          )}
          {searchOpen && (
            <div className="space-y-2 rounded border border-slate-200 bg-white p-2">
              <div className="flex gap-2">
                <Input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Village, taluka, district, city, pincode…" className="h-8 text-xs" />
                <Button type="button" size="sm" disabled={searching} onClick={() => void handleSearch()} className="bg-slate-800 text-white">Search</Button>
              </div>
              {searchResults.map((result) => (
                <button key={result.id} type="button" className="block w-full rounded border border-slate-100 p-2 text-left hover:bg-blue-50" onClick={() => { applyLookup(result, 'SEARCH'); setLocationMessage('Search result selected. Review and confirm the location before uploading.'); setSearchResults([]); }}>
                  <div className="font-semibold text-slate-800">{locationSummary({ ...result, accuracy: null, source: 'SEARCH', confirmed: false })}</div>
                  <div className="text-[11px] text-slate-500">{result.address || 'Address unavailable'}</div>
                </button>
              ))}
            </div>
          )}
          {mapOpen && (
            <div className="space-y-2">
              <LocationPicker latitude={location.latitude} longitude={location.longitude} allowClick onChange={handleMapChange} />
              {location.latitude !== null && location.longitude !== null && <Button type="button" variant="ghost" size="sm" className="text-[11px]" onClick={() => void refreshAddress()} disabled={searching}>Refresh address from adjusted point</Button>}
            </div>
          )}
        </div>
      )}

      <div className="space-y-1">
        <Label htmlFor="photo-category">Category</Label>
        <select id="photo-category" name="category" className="w-full rounded border bg-slate-50 p-1.5 text-xs" defaultValue="OTHER">
          {photoCategories.map((category) => <option key={category} value={category}>{formatPhotoCategory(category)}</option>)}
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="photo-description">Caption / Description</Label>
        <Textarea id="photo-description" name="description" placeholder="Description of work / defect…" rows={2} className="text-xs" />
      </div>

      <input type="hidden" name="latitude" value={location.latitude ?? ''} readOnly />
      <input type="hidden" name="longitude" value={location.longitude ?? ''} readOnly />
      <input type="hidden" name="gpsAccuracyM" value={location.accuracy ?? ''} readOnly />
      <input type="hidden" name="locationSource" value={location.source} readOnly />
      <input type="hidden" name="locationConfirmed" value={location.confirmed ? 'true' : 'false'} readOnly />
      <input type="hidden" name="village" value={location.village || ''} readOnly />
      <input type="hidden" name="taluka" value={location.taluka || ''} readOnly />
      <input type="hidden" name="district" value={location.district || ''} readOnly />
      <input type="hidden" name="state" value={location.state || ''} readOnly />
      <input type="hidden" name="pincode" value={location.pincode || ''} readOnly />
      <input type="hidden" name="address" value={location.address || ''} readOnly />

      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" size="sm" onClick={() => { if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current); objectUrlRef.current = null; setFile(null); setPreviewUrl(null); setLocation(emptyLocation()); onSuccess(); }}>Cancel</Button>
        <Button type="submit" size="sm" className="bg-blue-700 text-white" disabled={!file || !location.confirmed || detecting || uploading}>
          {uploading ? 'Uploading originals and stamp…' : 'Upload Photo'}
        </Button>
      </div>
    </form>
  );
}
