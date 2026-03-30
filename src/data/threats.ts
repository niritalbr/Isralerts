import type { ThreatArc } from '../types';

/**
 * Estimated launch regions based on publicly known conflict zones.
 * Ranges estimated from shelter-time data and known rocket types.
 */
export const THREAT_ARCS: ThreatArc[] = [
  {
    id: 'gaza_north',
    nameHe: 'רצועת עזה (צפון)',
    nameEn: 'Gaza Strip (North)',
    originLat: 31.52,
    originLng: 34.45,
    minRangeKm: 5,
    maxRangeKm: 75,
    color: '#ef4444',
  },
  {
    id: 'gaza_south',
    nameHe: 'רצועת עזה (דרום)',
    nameEn: 'Gaza Strip (South)',
    originLat: 31.25,
    originLng: 34.28,
    minRangeKm: 5,
    maxRangeKm: 45,
    color: '#dc2626',
  },
  {
    id: 'lebanon',
    nameHe: 'לבנון (דרום)',
    nameEn: 'Southern Lebanon',
    originLat: 33.28,
    originLng: 35.45,
    minRangeKm: 10,
    maxRangeKm: 200,
    color: '#22c55e',
  },
  {
    id: 'syria',
    nameHe: 'סוריה',
    nameEn: 'Syria',
    originLat: 33.0,
    originLng: 36.0,
    minRangeKm: 30,
    maxRangeKm: 300,
    color: '#eab308',
  },
  {
    id: 'yemen',
    nameHe: 'תימן (חות\'ים)',
    nameEn: 'Yemen (Houthis)',
    originLat: 15.35,
    originLng: 44.2,
    minRangeKm: 1500,
    maxRangeKm: 2500,
    color: '#f97316',
  },
  {
    id: 'iran',
    nameHe: 'איראן',
    nameEn: 'Iran',
    originLat: 32.65,
    originLng: 51.68,
    minRangeKm: 1000,
    maxRangeKm: 2000,
    color: '#a855f7',
  },
  {
    id: 'iraq',
    nameHe: 'עיראק (מיליציות)',
    nameEn: 'Iraq (Militias)',
    originLat: 33.3,
    originLng: 44.4,
    minRangeKm: 500,
    maxRangeKm: 1200,
    color: '#06b6d4',
  },
];

/**
 * Estimate likely launch origin based on shelter time.
 * Shorter shelter time = closer origin.
 * Qassam rockets: ~15 seconds per km
 * Grad rockets: ~10 seconds per km
 * Long-range missiles: ~5 seconds per km
 */
export function estimateDistanceFromShelterTime(shelterTimeSec: number): {
  minKm: number;
  maxKm: number;
  rocketType: string;
} {
  if (shelterTimeSec <= 15) {
    return { minKm: 2, maxKm: 10, rocketType: 'Short-range (Qassam)' };
  } else if (shelterTimeSec <= 30) {
    return { minKm: 10, maxKm: 25, rocketType: 'Short-range mortar/rocket' };
  } else if (shelterTimeSec <= 60) {
    return { minKm: 20, maxKm: 50, rocketType: 'Medium-range (Grad/Fajr)' };
  } else if (shelterTimeSec <= 90) {
    return { minKm: 40, maxKm: 100, rocketType: 'Medium-range rocket' };
  } else if (shelterTimeSec <= 180) {
    return { minKm: 80, maxKm: 200, rocketType: 'Long-range rocket' };
  } else {
    return { minKm: 200, maxKm: 2500, rocketType: 'Ballistic missile / cruise missile' };
  }
}
