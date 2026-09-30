export interface CityCoordinate {
  lat: number;
  lng: number;
}

export const cityCoords: Record<string, CityCoordinate> = {
  pune: { lat: 18.5204, lng: 73.8567 },
  mumbai: { lat: 19.076, lng: 72.8777 },
  delhi: { lat: 28.6139, lng: 77.209 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  hyderabad: { lat: 17.385, lng: 78.4867 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  kolkata: { lat: 22.5726, lng: 88.3639 },
  ahmedabad: { lat: 23.0225, lng: 72.5714 },
  jaipur: { lat: 26.9124, lng: 75.7873 },
  surat: { lat: 21.1702, lng: 72.8311 },
  lucknow: { lat: 26.8467, lng: 80.9462 },
  nagpur: { lat: 21.1458, lng: 79.0882 },
  indore: { lat: 22.7196, lng: 75.8577 },
  bhopal: { lat: 23.2599, lng: 77.4126 },
  chandigarh: { lat: 30.7333, lng: 76.7794 },
  kochi: { lat: 9.9312, lng: 76.2673 },
  coimbatore: { lat: 11.0168, lng: 76.9558 },
  vizag: { lat: 17.6868, lng: 83.2185 },
  visakhapatnam: { lat: 17.6868, lng: 83.2185 },
  patna: { lat: 25.5941, lng: 85.1376 },
  varanasi: { lat: 25.3176, lng: 82.9739 },
};

export const MAJOR_CITIES: string[] = [
  'Pune',
  'Mumbai',
  'Delhi',
  'Bangalore',
  'Hyderabad',
  'Chennai',
  'Kolkata',
  'Ahmedabad',
  'Jaipur',
  'Surat',
  'Lucknow',
  'Nagpur',
  'Indore',
  'Bhopal',
  'Chandigarh',
  'Kochi',
  'Coimbatore',
  'Vizag',
  'Patna',
  'Varanasi',
];

/**
 * Normalizes city string and returns lat/lng coordinates.
 * Falls back to Pune (18.5204, 73.8567) if unknown.
 */
export const getCityCoords = (city?: string | null): CityCoordinate => {
  if (!city || typeof city !== 'string') {
    return cityCoords.pune;
  }

  const normalized = city.trim().toLowerCase();
  if (cityCoords[normalized]) {
    return cityCoords[normalized];
  }

  // Check substring match
  for (const key of Object.keys(cityCoords)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return cityCoords[key];
    }
  }

  return cityCoords.pune;
};

/**
 * Standardizes city display name
 */
export const normalizeCityName = (city?: string | null): string => {
  if (!city || typeof city !== 'string') return 'Pune';
  const trimmed = city.trim();
  const lower = trimmed.toLowerCase();

  const match = MAJOR_CITIES.find(
    (c) => c.toLowerCase() === lower || lower.includes(c.toLowerCase()) || (lower === 'bengaluru' && c === 'Bangalore') || (lower === 'visakhapatnam' && c === 'Vizag')
  );

  if (match) return match;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
};
