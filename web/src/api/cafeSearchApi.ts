import type { CafePlaceSuggestion } from "../types/models";

interface PhotonFeature {
  readonly geometry?: { readonly coordinates?: readonly [number, number] };
  readonly properties?: {
    readonly osm_id?: number;
    readonly name?: string;
    readonly city?: string;
    readonly town?: string;
    readonly village?: string;
    readonly locality?: string;
    readonly state?: string;
    readonly countrycode?: string;
    readonly osm_key?: string;
    readonly osm_value?: string;
  };
}

interface PhotonResponse {
  readonly features?: readonly PhotonFeature[];
}

const CAFE_OSM_VALUES = new Set(["cafe", "coffee", "coffee_shop", "bakery", "tea", "fast_food"]);

/**
 * Queries OpenStreetMap's free, zero-API-key Photon geocoding API for cafés & coffee shops.
 */
export async function searchOsmCafes(
  query: string,
  signal?: AbortSignal
): Promise<readonly CafePlaceSuggestion[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(clean)}&limit=10`;
  const response = await fetch(url, { signal });
  if (!response.ok) return [];

  const data = (await response.json()) as PhotonResponse;
  const features = data.features ?? [];

  const parsed: { suggestion: CafePlaceSuggestion; priority: number }[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < features.length; i++) {
    const f = features[i]!;
    const props = f.properties;
    const coords = f.geometry?.coordinates;
    if (!props?.name || !coords || coords.length < 2) continue;

    const lon = Number(coords[0]);
    const lat = Number(coords[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;

    const city = props.city ?? props.town ?? props.village ?? props.locality ?? props.state ?? "";
    const countryCode = (props.countrycode ?? "").toUpperCase();
    const dedupeKey = `${props.name.toLowerCase()}:${city.toLowerCase()}:${countryCode}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const isCafe = CAFE_OSM_VALUES.has((props.osm_value ?? "").toLowerCase());
    parsed.push({
      priority: isCafe ? 0 : 1,
      suggestion: {
        id: `osm-${props.osm_id ?? i}-${i}`,
        name: props.name,
        city,
        countryCode,
        lat,
        lon,
        source: "osm",
      },
    });
  }

  return parsed
    .sort((a, b) => a.priority - b.priority)
    .slice(0, 6)
    .map((p) => p.suggestion);
}
