'use client';

import { importLibrary, setOptions } from '@googlemaps/js-api-loader';

export interface LocationLookup {
  id?: string;
  village: string | null;
  taluka: string | null;
  district: string | null;
  state: string | null;
  pincode: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
}

let configured = false;

export async function loadGoogleMaps() {
  configureGoogleMaps();

  const [maps, marker] = await Promise.all([
    importLibrary('maps'),
    importLibrary('marker'),
  ]);

  return {
    Map: maps.Map,
    InfoWindow: maps.InfoWindow,
    AdvancedMarkerElement: marker.AdvancedMarkerElement,
  };
}

export async function loadGooglePlaces() {
  configureGoogleMaps();
  const places = await importLibrary('places');
  return { PlaceAutocompleteElement: places.PlaceAutocompleteElement };
}

function configureGoogleMaps() {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    throw new Error('Google Maps is not configured. Add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to .env.local.');
  }

  if (!configured) {
    setOptions({ key: apiKey, v: 'weekly' });
    configured = true;
  }
}

function componentValue(
  components: Array<{ types: string[]; long_name?: string; longText?: string | null }>,
  types: string[],
) {
  const component = components.find((item) => types.some((type) => item.types.includes(type)));
  return component?.longText || component?.long_name || null;
}

function coordinates(location: google.maps.LatLng | google.maps.LatLngLiteral | null | undefined) {
  if (!location) return { latitude: null, longitude: null };
  const point = 'toJSON' in location ? location.toJSON() : location;
  return {
    latitude: Number.isFinite(point.lat) ? point.lat : null,
    longitude: Number.isFinite(point.lng) ? point.lng : null,
  };
}

export function normalizeGooglePlace(place: google.maps.places.Place): LocationLookup {
  const components = place.addressComponents || [];
  const point = coordinates(place.location);
  const district = componentValue(components, ['administrative_area_level_2', 'administrative_area_level_3', 'administrative_area_level_4']);
  const taluka = componentValue(components, ['administrative_area_level_3', 'administrative_area_level_4']) || district;

  return {
    id: place.id || undefined,
    village: componentValue(components, ['locality', 'postal_town', 'sublocality_level_1', 'administrative_area_level_3']),
    taluka,
    district,
    state: componentValue(components, ['administrative_area_level_1']),
    pincode: componentValue(components, ['postal_code']),
    address: place.formattedAddress || place.displayName || null,
    ...point,
  };
}

export function normalizeGoogleGeocoderResult(result: google.maps.GeocoderResult): LocationLookup {
  const point = result.geometry.location.toJSON();
  const district = componentValue(result.address_components, ['administrative_area_level_2', 'administrative_area_level_3', 'administrative_area_level_4']);
  const taluka = componentValue(result.address_components, ['administrative_area_level_3', 'administrative_area_level_4']) || district;

  return {
    id: result.place_id || undefined,
    village: componentValue(result.address_components, ['locality', 'postal_town', 'sublocality_level_1', 'administrative_area_level_3']),
    taluka,
    district,
    state: componentValue(result.address_components, ['administrative_area_level_1']),
    pincode: componentValue(result.address_components, ['postal_code']),
    address: result.formatted_address || null,
    latitude: point.lat,
    longitude: point.lng,
  };
}

export async function reverseGeocode(latitude: number, longitude: number): Promise<LocationLookup> {
  configureGoogleMaps();
  const { Geocoder } = await importLibrary('geocoding');
  const response = await new Geocoder().geocode({ location: { lat: latitude, lng: longitude } });
  const result = response.results[0];
  if (!result) throw new Error('No address was found for these coordinates.');
  return normalizeGoogleGeocoderResult(result);
}
