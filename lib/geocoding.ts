export interface LocationLookup {
  village: string | null;
  taluka: string | null;
  district: string | null;
  state: string | null;
  pincode: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
}

interface NominatimResult {
  place_id?: number;
  name?: string;
  display_name?: string;
  lat?: string;
  lon?: string;
  address?: Record<string, string | undefined>;
}

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org';
const INDIA_VIEWBOX = '68.0,24.7,74.5,19.0';
const responseCache = new Map<string, { expiresAt: number; value: unknown }>();
let requestQueue = Promise.resolve();
let lastRequestAt = 0;

function firstAddressValue(address: Record<string, string | undefined>, keys: string[]) {
  return keys.map((key) => address[key]).find((value) => Boolean(value)) || null;
}

function normalizePincode(value: string | null) {
  const match = value?.match(/\b\d{6}\b/);
  return match?.[0] || null;
}

export function normalizeNominatimResult(result: NominatimResult): LocationLookup {
  const address = result.address || {};
  const latitude = result.lat ? Number.parseFloat(result.lat) : null;
  const longitude = result.lon ? Number.parseFloat(result.lon) : null;

  return {
    village: firstAddressValue(address, ['village', 'hamlet', 'town', 'city', 'municipality', 'suburb']),
    taluka: firstAddressValue(address, ['subdistrict', 'subdivision', 'tehsil', 'taluk', 'taluka', 'block']),
    district: firstAddressValue(address, ['state_district', 'district', 'county']),
    state: firstAddressValue(address, ['state']),
    pincode: normalizePincode(firstAddressValue(address, ['postcode'])),
    address: result.display_name || null,
    latitude: Number.isFinite(latitude) ? latitude : null,
    longitude: Number.isFinite(longitude) ? longitude : null,
  };
}

async function nominatimFetch<T>(path: string): Promise<T> {
  const cached = responseCache.get(path);
  if (cached && cached.expiresAt > Date.now()) return cached.value as T;

  let release!: () => void;
  const previous = requestQueue;
  requestQueue = new Promise<void>((resolve) => { release = resolve; });
  await previous;

  try {
    const waitMs = Math.max(0, 1100 - (Date.now() - lastRequestAt));
    if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));
    const response = await fetch(`${NOMINATIM_URL}${path}`, {
      headers: {
        Accept: 'application/json',
        'Accept-Language': 'en-IN,en',
        'User-Agent': 'QualityControlSiteInspection/1.0 (civil-engineering-site-records)',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
    lastRequestAt = Date.now();
    if (!response.ok) throw new Error(`Geocoding provider returned ${response.status}`);
    const value = await response.json() as T;
    responseCache.set(path, { expiresAt: Date.now() + 10 * 60 * 1000, value });
    return value;
  } finally {
    release();
  }
}

export async function searchLocations(query: string): Promise<Array<LocationLookup & { id: string }>> {
  const params = new URLSearchParams({
    q: query,
    format: 'jsonv2',
    addressdetails: '1',
    limit: '8',
    countrycodes: 'in',
    viewbox: INDIA_VIEWBOX,
    namedetails: '1',
  });
  const results = await nominatimFetch<NominatimResult[]>(`/search?${params.toString()}`);

  return results
    .map((result) => ({
      id: String(result.place_id || `${result.lat}-${result.lon}`),
      ...normalizeNominatimResult(result),
    }))
    .filter((result) => result.latitude !== null && result.longitude !== null);
}

export async function reverseGeocode(latitude: number, longitude: number): Promise<LocationLookup> {
  const params = new URLSearchParams({
    lat: String(latitude),
    lon: String(longitude),
    format: 'jsonv2',
    addressdetails: '1',
    zoom: '18',
  });
  const result = await nominatimFetch<NominatimResult>(`/reverse?${params.toString()}`);
  return normalizeNominatimResult(result);
}
