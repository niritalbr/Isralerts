import type { Alert, Salvo, EscalationPeriod, CityStats, CityStatsExtended, HourCount } from '../types';
import { computeHourlyDistribution } from './stats';

// ── Salvo Detection ────────────────────────────────
// Alerts within SALVO_WINDOW_MS of each other are grouped into a "salvo"
const SALVO_WINDOW_MS = 2 * 60 * 1000; // 2 minutes

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function detectSalvos(alerts: Alert[]): Salvo[] {
  if (alerts.length === 0) return [];

  // Sort ascending by timestamp
  const sorted = [...alerts].sort((a, b) => a.timestamp - b.timestamp);
  const salvos: Salvo[] = [];
  let current: Alert[] = [sorted[0]];

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].timestamp - sorted[i - 1].timestamp <= SALVO_WINDOW_MS) {
      current.push(sorted[i]);
    } else {
      if (current.length >= 3) {
        salvos.push(buildSalvo(current));
      }
      current = [sorted[i]];
    }
  }
  if (current.length >= 3) {
    salvos.push(buildSalvo(current));
  }

  return salvos.sort((a, b) => b.size - a.size);
}

function buildSalvo(alerts: Alert[]): Salvo {
  const cities = [...new Set(alerts.map(a => a.cityName))];
  const zones = [...new Set(alerts.map(a => a.zone).filter(Boolean))];

  // Compute geographic spread (max distance between any two points)
  let maxDist = 0;
  for (let i = 0; i < alerts.length; i++) {
    for (let j = i + 1; j < alerts.length; j++) {
      const d = haversineKm(alerts[i].lat, alerts[i].lng, alerts[j].lat, alerts[j].lng);
      if (d > maxDist) maxDist = d;
    }
  }

  return {
    startTime: alerts[0].timestamp,
    endTime: alerts[alerts.length - 1].timestamp,
    alerts,
    cities,
    zones,
    size: alerts.length,
    spreadKm: Math.round(maxDist * 10) / 10,
  };
}

// ── Escalation Detection ───────────────────────────
export function detectEscalations(alerts: Alert[]): EscalationPeriod[] {
  if (alerts.length === 0) return [];

  // Count alerts per day
  const dailyCounts = new Map<string, number>();
  for (const a of alerts) {
    dailyCounts.set(a.date, (dailyCounts.get(a.date) || 0) + 1);
  }

  // Get date range
  const dates = [...dailyCounts.keys()].sort();
  if (dates.length < 31) return [];

  const allDates: string[] = [];
  const start = new Date(dates[0]);
  const end = new Date(dates[dates.length - 1]);
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    allDates.push(d.toISOString().slice(0, 10));
  }

  const result: EscalationPeriod[] = [];
  for (let i = 30; i < allDates.length; i++) {
    const date = allDates[i];
    const count = dailyCounts.get(date) || 0;

    // 30-day lookback
    const window: number[] = [];
    for (let j = i - 30; j < i; j++) {
      window.push(dailyCounts.get(allDates[j]) || 0);
    }

    const avg = window.reduce((s, v) => s + v, 0) / window.length;
    const variance = window.reduce((s, v) => s + (v - avg) ** 2, 0) / window.length;
    const stdDev = Math.sqrt(variance);
    const zScore = stdDev > 0 ? (count - avg) / stdDev : 0;

    result.push({
      date,
      count,
      avg30d: Math.round(avg * 10) / 10,
      stdDev: Math.round(stdDev * 10) / 10,
      zScore: Math.round(zScore * 100) / 100,
      isEscalation: zScore >= 2,
    });
  }

  return result;
}

// ── Sirens-to-Silence Ratio ────────────────────────
export function computeSirenRatio(
  cityStats: CityStats[],
  alerts: Alert[],
  referenceDate?: string, // default: earliest alert date to today
): CityStatsExtended[] {
  // Get total day span
  let minDate = Infinity;
  let maxDate = -Infinity;
  for (const a of alerts) {
    if (a.timestamp < minDate) minDate = a.timestamp;
    if (a.timestamp > maxDate) maxDate = a.timestamp;
  }
  const totalDays = Math.max(1, Math.ceil((maxDate - minDate) / (24 * 60 * 60 * 1000)));

  // Group alert dates by city
  const cityAlertDates = new Map<string, Set<string>>();
  for (const a of alerts) {
    if (!cityAlertDates.has(a.cityName)) {
      cityAlertDates.set(a.cityName, new Set());
    }
    cityAlertDates.get(a.cityName)!.add(a.date);
  }

  return cityStats.map(city => {
    const alertDates = cityAlertDates.get(city.name);
    const alertDays = alertDates?.size || 0;
    const quietDays = totalDays - alertDays;
    return {
      ...city,
      alertDays,
      quietDays,
      sirenRatio: alertDays / totalDays,
    };
  });
}

// ── Top Salvos Summary ─────────────────────────────
export function getTopSalvos(salvos: Salvo[], limit = 10): Salvo[] {
  return salvos.slice(0, limit);
}

// ── Peak day stats ─────────────────────────────────
export function getPeakDay(alerts: Alert[]): { date: string; count: number } | null {
  if (alerts.length === 0) return null;
  const counts = new Map<string, number>();
  for (const a of alerts) {
    counts.set(a.date, (counts.get(a.date) || 0) + 1);
  }
  let peakDate = '';
  let peakCount = 0;
  for (const [date, count] of counts) {
    if (count > peakCount) {
      peakDate = date;
      peakCount = count;
    }
  }
  return { date: peakDate, count: peakCount };
}

// ── City hourly for comparison ─────────────────────
export function computeCityHourly(alerts: Alert[], cityName: string): HourCount[] {
  const cityAlerts = alerts.filter(a => a.cityName === cityName);
  return computeHourlyDistribution(cityAlerts);
}

// ── Haversine export for reuse ─────────────────────
export { haversineKm };
