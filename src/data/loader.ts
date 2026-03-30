import type { Alert, AlertType, CityInfo, RawEventsData } from '../types';
import { getCachedData, setCachedData } from './cache';
import { enrichShelterTimes } from './shelter';

const EVENTS_URL = 'https://raw.githubusercontent.com/oref-alerts/oref-alerts.github.io/main/events.js';
const CITIES_URL = 'https://raw.githubusercontent.com/eladnava/pikud-haoref-api/master/cities.json';
const AREAS_URL = 'https://raw.githubusercontent.com/oref-alerts/oref-alerts.github.io/main/areas-catalog.json';

function parseAlertType(k: string): AlertType {
  switch (k) {
    case 'r': return 'rocket';
    case 'd': return 'drone';
    case 'w': return 'warning';
    default: return 'rocket';
  }
}

function normalizeHebrew(s: string): string {
  return s.replace(/[\u0591-\u05C7]/g, '').replace(/["\s-]+/g, ' ').trim();
}

export interface LoadProgress {
  step: string;
  progress: number;
}

export async function loadAllData(
  onProgress?: (p: LoadProgress) => void
): Promise<{ alerts: Alert[]; cities: CityInfo[] }> {
  onProgress?.({ step: 'loadingEvents', progress: 0 });

  // Fetch all 3 sources in parallel
  const [eventsText, citiesJson, areasJson] = await Promise.all([
    fetch(EVENTS_URL).then(r => {
      if (!r.ok) throw new Error(`Failed to fetch events: ${r.status}`);
      return r.text();
    }),
    fetch(CITIES_URL).then(r => {
      if (!r.ok) throw new Error(`Failed to fetch cities: ${r.status}`);
      return r.json() as Promise<CityInfo[]>;
    }),
    fetch(AREAS_URL).then(r => {
      if (!r.ok) throw new Error(`Failed to fetch areas: ${r.status}`);
      return r.json() as Promise<Record<string, string>>;
    }),
  ]);

  onProgress?.({ step: 'processingData', progress: 40 });

  // Parse events.js — it's a JS file that sets `const EVENTS_BY_AREA = {...}`
  let eventsData: RawEventsData;
  try {
    const jsonStr = eventsText
      .replace(/^[^{]*/, '')    // remove everything before first {
      .replace(/;[\s]*$/, '');  // remove trailing semicolon
    eventsData = JSON.parse(jsonStr);
  } catch {
    // Try eval-based extraction as fallback
    const fn = new Function(`${eventsText}; return EVENTS_BY_AREA;`);
    eventsData = fn() as RawEventsData;
  }

  onProgress?.({ step: 'processingData', progress: 60 });

  // Build lookup: normalized Hebrew name → CityInfo
  const cityByName = new Map<string, CityInfo>();
  for (const city of citiesJson) {
    if (city.lat === 0 && city.lng === 0) continue;
    const norm = normalizeHebrew(city.name);
    if (!cityByName.has(norm)) {
      cityByName.set(norm, city);
    }
  }

  // Build lookup: area-key → Hebrew name from areas catalog
  const areaToHebrew = new Map<string, string>();
  for (const [key, name] of Object.entries(areasJson)) {
    areaToHebrew.set(key, name);
  }

  onProgress?.({ step: 'processingData', progress: 70 });

  // Join: events → area name → city coordinates
  const alerts: Alert[] = [];
  const unmatchedAreas = new Set<string>();

  for (const [areaKey, areaData] of Object.entries(eventsData)) {
    const hebrewName = areaToHebrew.get(areaKey) || areaData.name;
    const normalizedName = normalizeHebrew(hebrewName);

    // Try exact match first, then partial
    let city = cityByName.get(normalizedName);
    if (!city) {
      // Try matching by checking if city name is contained in area name or vice versa
      for (const [norm, c] of cityByName) {
        if (normalizedName.includes(norm) || norm.includes(normalizedName)) {
          city = c;
          break;
        }
      }
    }

    if (!city) {
      unmatchedAreas.add(hebrewName);
      continue;
    }

    for (const evt of areaData.events) {
      const [year, month, day] = evt.d.split('-').map(Number);
      const [hours, minutes] = evt.s.split(':').map(Number);
      const timestamp = new Date(year, month - 1, day, hours, minutes).getTime();

      alerts.push({
        date: evt.d,
        time: evt.s,
        timestamp,
        lat: city.lat,
        lng: city.lng,
        cityName: hebrewName,
        cityNameEn: city.name_en || hebrewName,
        zone: city.zone || '',
        zoneEn: city.zone_en || '',
        type: parseAlertType(evt.k),
        shelterTime: 0,
        countdown: city.countdown || 0,
        areaKey,
      });
    }
  }

  onProgress?.({ step: 'processingData', progress: 85 });

  if (unmatchedAreas.size > 0) {
    console.warn(`Unmatched areas (${unmatchedAreas.size}):`, [...unmatchedAreas].slice(0, 20));
  }

  console.log(`Loaded ${alerts.length} alerts from ${Object.keys(eventsData).length} areas. ${unmatchedAreas.size} areas unmatched.`);

  // Sort by timestamp descending (newest first)
  alerts.sort((a, b) => b.timestamp - a.timestamp);

  // Enrich with real shelter times from bundled data
  const enriched = enrichShelterTimes(alerts);
  console.log(`Enriched ${enriched} alerts with real shelter times`);
  onProgress?.({ step: 'processingData', progress: 100 });

  return { alerts, cities: citiesJson.filter(c => c.lat !== 0 || c.lng !== 0) };
}

/**
 * Load data with IndexedDB caching.
 * - If cache exists: return cached data immediately, then refresh in background.
 * - If no cache: fetch from network, cache it, then return.
 * onUpdate is called when background refresh finds new data.
 */
export async function loadWithCache(
  onProgress?: (p: LoadProgress) => void,
  onUpdate?: (data: { alerts: Alert[]; cities: CityInfo[] }) => void
): Promise<{ alerts: Alert[]; cities: CityInfo[]; fromCache: boolean }> {
  // Try cache first
  const cached = await getCachedData();
  if (cached) {
    console.log(`Loaded ${cached.alertCount} alerts from cache (saved ${new Date(cached.savedAt).toLocaleString()})`);
    onProgress?.({ step: 'loadedFromCache', progress: 100 });

    // Background refresh — don't await
    fetchAndCache(onUpdate);

    return { alerts: cached.alerts, cities: cached.cities, fromCache: true };
  }

  // No cache — full network load
  const data = await loadAllData(onProgress);
  // Cache in background (don't block return)
  setCachedData(data.alerts, data.cities);
  return { ...data, fromCache: false };
}

async function fetchAndCache(
  onUpdate?: (data: { alerts: Alert[]; cities: CityInfo[] }) => void
): Promise<void> {
  try {
    const data = await loadAllData();
    // Always update cache (shelter enrichment may produce different values)
    await setCachedData(data.alerts, data.cities);
    console.log(`Background refresh: cached ${data.alerts.length} alerts with shelter data`);
    onUpdate?.(data);
  } catch (e) {
    console.warn('Background refresh failed:', e);
  }
}
