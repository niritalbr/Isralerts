import type { Alert, FilterState } from '../types';

// ── URL Sharing ────────────────────────────────────
export function encodeFiltersToURL(filters: FilterState, tab: string, lang: string): string {
  const params = new URLSearchParams();
  if (filters.preset !== 'all') params.set('preset', filters.preset);
  if (filters.dateFrom) params.set('from', filters.dateFrom);
  if (filters.dateTo) params.set('to', filters.dateTo);
  if (filters.types.length > 0) params.set('types', filters.types.join(','));
  if (filters.zones.length > 0) params.set('zones', filters.zones.join(','));
  if (filters.searchQuery) params.set('q', filters.searchQuery);
  if (tab !== 'map') params.set('tab', tab);
  if (lang !== 'he') params.set('lang', lang);

  const hash = params.toString();
  return hash ? `${window.location.origin}${window.location.pathname}#${hash}` : window.location.href;
}

export function decodeFiltersFromURL(): {
  filters: Partial<FilterState>;
  tab?: string;
  lang?: string;
} | null {
  const hash = window.location.hash.slice(1);
  if (!hash) return null;

  try {
    const params = new URLSearchParams(hash);
    const result: { filters: Partial<FilterState>; tab?: string; lang?: string } = { filters: {} };

    const preset = params.get('preset');
    if (preset) result.filters.preset = preset as FilterState['preset'];
    const from = params.get('from');
    if (from) result.filters.dateFrom = from;
    const to = params.get('to');
    if (to) result.filters.dateTo = to;
    const types = params.get('types');
    if (types) result.filters.types = types.split(',') as FilterState['types'];
    const zones = params.get('zones');
    if (zones) result.filters.zones = zones.split(',');
    const q = params.get('q');
    if (q) result.filters.searchQuery = q;

    const tab = params.get('tab');
    if (tab) result.tab = tab;
    const lang = params.get('lang');
    if (lang) result.lang = lang;

    return result;
  } catch {
    return null;
  }
}

// ── Export CSV ──────────────────────────────────────
export function exportCSV(alerts: Alert[], filename = 'redalert-data.csv') {
  const headers = ['date', 'time', 'city_he', 'city_en', 'zone', 'zone_en', 'type', 'shelter_time_sec', 'lat', 'lng'];
  const rows = alerts.map(a => [
    a.date, a.time, a.cityName, a.cityNameEn, a.zone, a.zoneEn,
    a.type, a.shelterTime, a.lat, a.lng,
  ]);

  const csv = [
    headers.join(','),
    ...rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')),
  ].join('\n');

  downloadBlob(csv, filename, 'text/csv;charset=utf-8;');
}

// ── Export GeoJSON ─────────────────────────────────
export function exportGeoJSON(alerts: Alert[], filename = 'redalert-data.geojson') {
  const geojson = {
    type: 'FeatureCollection',
    features: alerts.map(a => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [a.lng, a.lat],
      },
      properties: {
        date: a.date,
        time: a.time,
        cityName: a.cityName,
        cityNameEn: a.cityNameEn,
        zone: a.zone,
        zoneEn: a.zoneEn,
        type: a.type,
        shelterTime: a.shelterTime,
      },
    })),
  };

  downloadBlob(JSON.stringify(geojson, null, 2), filename, 'application/geo+json');
}

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob(['\ufeff' + content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
