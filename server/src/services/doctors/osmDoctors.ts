import { getCityCoords, normalizeCityName } from '../../data/cityCoords.js';

export interface OSMDoctor {
  id: string;
  name: string;
  specialty: string;
  hospital_name: string;
  city: string;
  address: string;
  phone: string | null;
  lat: number;
  lng: number;
  source: 'osm';
  qualification?: string | null;
  experience_yrs?: number | null;
  is_available: boolean;
  avatar_url?: string | null;
}

interface CacheEntry {
  timestamp: number;
  data: OSMDoctor[];
}

// In-memory cache for 1 hour per city
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const osmCache = new Map<string, CacheEntry>();

/**
 * Fetch real doctors and clinics near the specified city using OpenStreetMap Overpass API
 * - Timeout: 10s
 * - Cache: 1 hour in memory
 * - Returns [] on failure or timeout (never crashes)
 */
export const fetchOSMDoctors = async (
  cityInput: string,
  options?: { forceRefresh?: boolean }
): Promise<OSMDoctor[]> => {
  const city = normalizeCityName(cityInput);
  const cacheKey = city.toLowerCase();

  // Check cache unless forceRefresh is true
  if (!options?.forceRefresh) {
    const cached = osmCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return cached.data;
    }
  }

  const coords = getCityCoords(city);

  const query = `[out:json][timeout:25];
(
  node["amenity"="doctors"](around:20000,${coords.lat},${coords.lng});
  node["amenity"="hospital"](around:20000,${coords.lat},${coords.lng});
  node["healthcare"="doctor"](around:20000,${coords.lat},${coords.lng});
);
out body 50;`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

    const response = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'HemocareManagementSystem/1.0',
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.warn(`[OSM Overpass] Received status ${response.status} for city ${city}`);
      return osmCache.get(cacheKey)?.data || [];
    }

    const json: any = await response.json();
    const elements: any[] = json?.elements || [];

    const doctors: OSMDoctor[] = elements
      .filter((el) => el && el.tags && (el.tags.name || el.tags['healthcare:speciality'] || el.tags.amenity))
      .map((el) => {
        const tags = el.tags || {};
        const rawName = tags.name || tags['operator'] || 'Healthcare Medical Clinic';
        const formattedName = rawName.startsWith('Dr.') || rawName.startsWith('Dr ') ? rawName : rawName;

        const specialty =
          tags['healthcare:speciality'] ||
          tags['speciality'] ||
          tags['specialty'] ||
          (tags.amenity === 'hospital' ? 'General & Emergency Medicine' : 'General Physician');

        const streetAddress = [tags['addr:street'], tags['addr:housenumber'], tags['addr:suburb'], tags['addr:district']]
          .filter(Boolean)
          .join(', ');

        const address =
          [streetAddress, tags['addr:city'] || city].filter(Boolean).join(', ') || `${rawName}, ${city}`;

        return {
          id: `osm-${el.id}`,
          name: formattedName,
          specialty,
          hospital_name: rawName,
          city,
          address,
          phone: tags.phone || tags['contact:phone'] || tags['contact:mobile'] || null,
          lat: el.lat,
          lng: el.lon,
          source: 'osm' as const,
          qualification: tags['medical_system:western'] ? 'Western Medicine (MBBS / Specialist)' : 'Registered Medical Practitioner',
          experience_yrs: 8,
          is_available: true,
          avatar_url: null,
        };
      });

    // Save to cache
    osmCache.set(cacheKey, {
      timestamp: Date.now(),
      data: doctors,
    });

    return doctors;
  } catch (err: any) {
    if (err.name === 'AbortError') {
      console.warn(`[OSM Overpass] Request timed out after 10s for ${city}`);
    } else {
      console.warn(`[OSM Overpass] Request failed for ${city}:`, err?.message || err);
    }

    // Return cached data if available, else empty list
    return osmCache.get(cacheKey)?.data || [];
  }
};
