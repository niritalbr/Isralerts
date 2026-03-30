import type { POI } from '../types';

const OVERPASS_API = 'https://overpass-api.de/api/interpreter';
const ISRAEL_BBOX = '(29.4,34.2,33.4,35.9)';

async function queryOverpass(amenity: string): Promise<POI[]> {
  const query = `[out:json][timeout:30];
    node["amenity"="${amenity}"]${ISRAEL_BBOX};
    out body;`;

  const resp = await fetch(OVERPASS_API, {
    method: 'POST',
    body: `data=${encodeURIComponent(query)}`,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });

  if (!resp.ok) throw new Error(`Overpass API error: ${resp.status}`);
  const json = await resp.json();

  const type = amenity === 'school' ? 'school' as const
    : amenity === 'hospital' ? 'hospital' as const
    : 'shelter' as const;

  return (json.elements || []).map((el: { lat: number; lon: number; tags?: Record<string, string> }) => ({
    lat: el.lat,
    lng: el.lon,
    name: el.tags?.name || el.tags?.['name:he'] || el.tags?.['name:en'] || amenity,
    type,
  }));
}

let cachedPOIs: POI[] | null = null;

export async function loadPOIs(): Promise<POI[]> {
  if (cachedPOIs) return cachedPOIs;

  try {
    const [schools, hospitals] = await Promise.all([
      queryOverpass('school'),
      queryOverpass('hospital'),
    ]);

    cachedPOIs = [...schools, ...hospitals];
    console.log(`Loaded ${schools.length} schools + ${hospitals.length} hospitals from Overpass`);
    return cachedPOIs;
  } catch (e) {
    console.warn('Overpass API failed:', e);
    return [];
  }
}

/** Count how many alerts occurred within radiusKm of each POI */
export function countAlertsNearPOIs(
  pois: POI[],
  alerts: { lat: number; lng: number }[],
  radiusKm = 1,
): POI[] {
  const R = 6371;
  const cosLat = (lat: number) => Math.cos(lat * Math.PI / 180);

  // Build a grid index for alerts to avoid O(n*m)
  const alertsByCell = new Map<string, { lat: number; lng: number }[]>();
  const cellSize = radiusKm / 111; // ~degrees per km at lat ~31°

  for (const a of alerts) {
    const key = `${Math.floor(a.lat / cellSize)},${Math.floor(a.lng / cellSize)}`;
    if (!alertsByCell.has(key)) alertsByCell.set(key, []);
    alertsByCell.get(key)!.push(a);
  }

  return pois.map(poi => {
    const cellX = Math.floor(poi.lat / cellSize);
    const cellY = Math.floor(poi.lng / cellSize);
    let count = 0;

    // Check surrounding cells
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const key = `${cellX + dx},${cellY + dy}`;
        const cell = alertsByCell.get(key);
        if (!cell) continue;
        for (const a of cell) {
          const dLat = (a.lat - poi.lat) * Math.PI / 180;
          const dLng = (a.lng - poi.lng) * Math.PI / 180;
          const x = Math.sin(dLat / 2) ** 2 +
            cosLat(poi.lat) * cosLat(a.lat) * Math.sin(dLng / 2) ** 2;
          const dist = R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
          if (dist <= radiusKm) count++;
        }
      }
    }

    return { ...poi, alertsNearby: count };
  });
}
