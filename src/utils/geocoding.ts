const NOMINATIM_SEARCH_URL = 'https://nominatim.openstreetmap.org/search';

/** A place returned by the geocoder that the user can pick as the localidad location. */
export interface GeoCandidate {
  id: number;
  label: string;
  lat: number;
  lng: number;
}

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  category: string;
  type: string;
}

// Only populated places / administrative areas. Streets, shops, etc. are discarded.
const PLACE_CATEGORIES = ['boundary', 'place'];

const round6 = (n: number) => parseFloat(n.toFixed(6));

/**
 * Looks up a localidad by name inside a province using Nominatim's *structured*
 * search (city + state). Unlike free text ("Ushuaia, Santa Fe, Argentina"), the
 * province is a real filter here, so a street called "Ushuaia" in Santa Fe is not
 * returned as if it were the city.
 *
 * Returns up to 5 distinct candidates so the user can choose the right one.
 */
export async function searchLocalidadCandidates(
  nombre: string,
  provincia: string,
): Promise<GeoCandidate[]> {
  const params = new URLSearchParams({
    city: nombre.trim(),
    state: provincia,
    country: 'Argentina',
    countrycodes: 'ar',
    format: 'jsonv2',
    limit: '5',
  });

  const res = await fetch(`${NOMINATIM_SEARCH_URL}?${params}`, {
    headers: { 'Accept-Language': 'es' },
  });
  if (!res.ok) throw new Error(`Geocoding failed: ${res.status}`);

  const results: NominatimResult[] = await res.json();

  const seen = new Set<string>();
  const candidates: GeoCandidate[] = [];
  for (const r of results) {
    if (!PLACE_CATEGORIES.includes(r.category)) continue;
    const lat = round6(parseFloat(r.lat));
    const lng = round6(parseFloat(r.lon));
    // Nominatim often returns the same place twice (the municipality and the town): keep one.
    const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    candidates.push({ id: r.place_id, label: r.display_name, lat, lng });
  }
  return candidates;
}
