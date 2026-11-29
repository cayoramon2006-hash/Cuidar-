// Busca de hospitais e unidades de saúde próximas usando a Overpass API
// (dados abertos do OpenStreetMap). Não precisa de chave nem de back-end.

export type PlaceKind = 'hospital' | 'clinic';

export type NearbyPlace = {
  id: string;
  name: string;
  kind: PlaceKind;
  latitude: number;
  longitude: number;
  distanceKm: number;
  phone?: string;
  address?: string;
};

type OverpassElement = {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

// Começa perto e, se não achar nada, amplia (útil em cidades pequenas).
const RADIUS_STEPS_METERS = [10_000, 30_000, 80_000];
const MAX_RESULTS = 8;
const REQUEST_TIMEOUT_MS = 20_000;

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}

// Distância em linha reta (fórmula de Haversine), em km.
export function distanceInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function buildQuery(lat: number, lon: number, radius: number) {
  const around = `(around:${radius},${lat},${lon})`;
  return `[out:json][timeout:20];
(
  node["amenity"="hospital"]${around};
  way["amenity"="hospital"]${around};
  relation["amenity"="hospital"]${around};
  node["amenity"="clinic"]${around};
  way["amenity"="clinic"]${around};
);
out center tags;`;
}

async function postQuery(endpoint: string, query: string): Promise<OverpassElement[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Overpass respondeu com status ${response.status}`);
    }

    const json = (await response.json()) as { elements?: OverpassElement[] };
    return json.elements ?? [];
  } finally {
    clearTimeout(timer);
  }
}

async function runQuery(query: string): Promise<OverpassElement[]> {
  let lastError: unknown;

  for (const endpoint of ENDPOINTS) {
    try {
      return await postQuery(endpoint, query);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Falha ao consultar o serviço de mapas.');
}

function cleanPhone(raw?: string) {
  if (!raw) return undefined;
  // Alguns cadastros têm vários números separados por ";" — usamos o primeiro.
  const first = raw.split(/[;,/]/)[0]?.trim();
  return first ? first : undefined;
}

function buildAddress(tags: Record<string, string>) {
  const street = tags['addr:street'];
  const number = tags['addr:housenumber'];
  const suburb = tags['addr:suburb'];
  const city = tags['addr:city'];

  const line1 = [street, number].filter(Boolean).join(', ');
  const parts = [line1, suburb, city].filter((part) => part && part.length > 0);
  return parts.length > 0 ? parts.join(' - ') : undefined;
}

function toPlace(element: OverpassElement, userLat: number, userLon: number): NearbyPlace | null {
  const latitude = element.lat ?? element.center?.lat;
  const longitude = element.lon ?? element.center?.lon;
  if (latitude === undefined || longitude === undefined) return null;

  const tags = element.tags ?? {};
  const kind: PlaceKind = tags.amenity === 'hospital' ? 'hospital' : 'clinic';
  const fallbackName = kind === 'hospital' ? 'Hospital (sem nome cadastrado)' : 'Unidade de saúde';

  return {
    id: `${element.type}-${element.id}`,
    name: tags.name ?? fallbackName,
    kind,
    latitude,
    longitude,
    distanceKm: distanceInKm(userLat, userLon, latitude, longitude),
    phone: cleanPhone(tags.phone ?? tags['contact:phone']),
    address: buildAddress(tags),
  };
}

export async function findNearbyHealthPlaces(lat: number, lon: number): Promise<NearbyPlace[]> {
  for (const radius of RADIUS_STEPS_METERS) {
    const elements = await runQuery(buildQuery(lat, lon, radius));

    const places = elements
      .map((element) => toPlace(element, lat, lon))
      .filter((place): place is NearbyPlace => place !== null);

    if (places.length > 0) {
      return places
        // hospitais antes de clínicas; dentro de cada grupo, o mais perto primeiro
        .sort((a, b) =>
          a.kind === b.kind ? a.distanceKm - b.distanceKm : a.kind === 'hospital' ? -1 : 1,
        )
        .slice(0, MAX_RESULTS);
    }
  }

  return [];
}

export function formatDistance(km: number) {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1).replace('.', ',')} km`;
}

export function directionsUrl(place: Pick<NearbyPlace, 'latitude' | 'longitude'>) {
  return `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;
}

export function phoneUrl(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}
