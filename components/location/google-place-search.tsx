'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, MapPin } from 'lucide-react';
import { loadGooglePlaces, normalizeGooglePlace, type LocationLookup } from '@/lib/google-maps';

interface GooglePlaceSearchProps {
  onSelect: (result: LocationLookup) => void;
  placeholder?: string;
}

export function GooglePlaceSearch({ onSelect, placeholder = 'Search village, town, city or address...' }: GooglePlaceSearchProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelect);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    let cancelled = false;
    let autocomplete: google.maps.places.PlaceAutocompleteElement | null = null;

    const initialize = async () => {
      try {
        const { PlaceAutocompleteElement } = await loadGooglePlaces();
        if (cancelled || !containerRef.current) return;

        autocomplete = new PlaceAutocompleteElement({
          includedRegionCodes: ['in'],
          requestedRegion: 'IN',
          requestedLanguage: 'en',
          placeholder,
          description: 'Search for a place or address',
        });
        autocomplete.className = 'google-place-autocomplete';
        autocomplete.addEventListener('gmp-select', async (event) => {
          setError(null);
          setLoading(true);
          try {
            const place = event.placePrediction.toPlace();
            await place.fetchFields({ fields: ['addressComponents', 'formattedAddress', 'location', 'displayName'] });
            onSelectRef.current(normalizeGooglePlace(place));
          } catch (selectionError) {
            setError(selectionError instanceof Error ? selectionError.message : 'Could not load the selected place.');
          } finally {
            setLoading(false);
          }
        });
        autocomplete.addEventListener('gmp-error', () => setError('Google Places search is unavailable right now.'));
        containerRef.current.replaceChildren(autocomplete);
        setError(null);
      } catch (initializationError) {
        setError(initializationError instanceof Error ? initializationError.message : 'Google Maps could not be loaded.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void initialize();
    return () => {
      cancelled = true;
      autocomplete?.remove();
    };
  }, [placeholder]);

  return (
    <div className="space-y-1.5">
      <div ref={containerRef} className="min-h-10 w-full rounded-lg border border-slate-200 bg-white" />
      {loading && <div className="flex items-center gap-1.5 text-[11px] text-slate-500"><Loader2 className="h-3 w-3 animate-spin" /> Loading Google Places...</div>}
      {error && <div className="flex items-start gap-1.5 text-[11px] text-red-700"><MapPin className="mt-0.5 h-3 w-3 shrink-0" />{error}</div>}
    </div>
  );
}
