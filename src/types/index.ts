export interface RawEvent {
  d: string; // date YYYY-MM-DD
  s: string; // time HH:MM
  k: string; // category: r=rocket, d=drone, w=warning
  si: number; // event type index
}

export interface RawAreaData {
  name: string;
  events: RawEvent[];
}

export type RawEventsData = Record<string, RawAreaData>;

export interface CityInfo {
  id: number;
  name: string;
  name_en: string;
  zone: string;
  zone_en: string;
  countdown: number;
  lat: number;
  lng: number;
}

export type AlertType = 'rocket' | 'drone' | 'warning';

export interface Alert {
  date: string;       // YYYY-MM-DD
  time: string;       // HH:MM
  timestamp: number;  // epoch ms
  lat: number;
  lng: number;
  cityName: string;
  cityNameEn: string;
  zone: string;
  zoneEn: string;
  type: AlertType;
  shelterTime: number;  // actual shelter duration in seconds (from event start to "event ended")
  countdown: number;    // HFC-assigned time to reach shelter in seconds (per-city constant)
  areaKey: string;
}

export interface CityStats {
  name: string;
  nameEn: string;
  lat: number;
  lng: number;
  zone: string;
  zoneEn: string;
  totalAlerts: number;
  rockets: number;
  drones: number;
  warnings: number;
  shelterTime: number;
}

export interface ZoneStats {
  name: string;
  nameEn: string;
  totalAlerts: number;
  rockets: number;
  drones: number;
  warnings: number;
  cities: number;
}

export interface FilterState {
  dateFrom: string | null;
  dateTo: string | null;
  types: AlertType[];
  zones: string[];
  searchQuery: string;
  preset: DatePreset;
}

export type DatePreset = 'all' | 'oct7' | 'im_klavia' | 'shaagat_haari' | 'last_year' | 'last_month' | 'last_week' | 'last_24h' | 'custom';

export type Lang = 'he' | 'en';

export interface HourCount {
  hour: number;
  count: number;
  rockets: number;
  drones: number;
  warnings: number;
}

export interface DailyCount {
  date: string;
  count: number;
  rockets: number;
  drones: number;
  warnings: number;
}

export interface DayOfWeekCount {
  day: number;
  label: string;
  count: number;
}

// ── Conflict timeline ──────────────────────────────
export interface MilitaryOperation {
  id: string;
  nameHe: string;
  nameEn: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  color: string;
}

// ── Salvo detection ────────────────────────────────
export interface Salvo {
  startTime: number;   // epoch ms
  endTime: number;
  alerts: Alert[];
  cities: string[];
  zones: string[];
  size: number;
  spreadKm: number;    // geographic spread
}

// ── Escalation ─────────────────────────────────────
export interface EscalationPeriod {
  date: string;
  count: number;
  avg30d: number;
  stdDev: number;
  zScore: number;
  isEscalation: boolean;
}

// ── Population ─────────────────────────────────────
export interface CityPopulation {
  name: string;
  nameEn: string;
  population: number;
}

export interface CityStatsExtended extends CityStats {
  population?: number;
  alertsPerCapita?: number;
  alertDays: number;
  quietDays: number;
  sirenRatio: number;  // alertDays / totalDays
}

// ── POI (schools, hospitals) ───────────────────────
export interface POI {
  lat: number;
  lng: number;
  name: string;
  type: 'school' | 'hospital' | 'shelter';
  alertsNearby?: number;
}

// ── Launch origin estimation ───────────────────────
export interface ThreatArc {
  id: string;
  nameHe: string;
  nameEn: string;
  originLat: number;
  originLng: number;
  minRangeKm: number;
  maxRangeKm: number;
  color: string;
}

// ── City comparison ────────────────────────────────
export interface ComparisonCity {
  name: string;
  nameEn: string;
  stats: CityStats;
  hourly: HourCount[];
  daily: DailyCount[];
}

// ── "If this were your city" ───────────────────────
export interface OverlayCircle {
  lat: number;
  lng: number;
  radiusKm: number;
  label: string;
}

// ── Iranian strike operations ──────────────────────
export type WeaponType = 'ballistic_missile' | 'cruise_missile' | 'drone' | 'artillery';

export interface StrikeTarget {
  name: string;
  nameHe: string;
  lat: number;
  lng: number;
  description: string;
}

export interface StrikeWeapon {
  type: WeaponType;
  name: string;
  count: number;
  rangeKm?: number;
  warheadKg?: number;
}

export interface IranianStrike {
  id: string;
  operationName: string | null;
  operationNameHe: string | null;
  operationNameFa: string | null;
  date: string;            // YYYY-MM-DD (start)
  endDate: string | null;  // YYYY-MM-DD (if multi-day)
  targetCountries: string[];
  targetCountriesHe: string[];
  executedBy: string[];
  weapons: StrikeWeapon[];
  totalProjectiles: number;
  launchSites: string[];
  targets: StrikeTarget[];
  interceptionRate: number | null;   // 0-1, null if unknown
  killed: number | null;
  injured: number | null;
  damageUsd: number | null;
  context: string;
  contextHe: string;
  redAlertCorrelation: boolean;
  wikiUrl: string;
}

export interface PairedStrike extends IranianStrike {
  matchedAlerts: Alert[];
  alertCount: number;
  citiesHit: string[];
  zonesHit: string[];
  firstAlertTime: number | null;
  lastAlertTime: number | null;
  durationMinutes: number | null;
  avgDailyAlerts30d: number;
}
