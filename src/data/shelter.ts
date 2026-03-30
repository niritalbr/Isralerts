import type { Alert } from '../types';
import shelterSessions from './shelter-sessions.json';

// Pre-computed shelter session data: "normalizedCity::date::HH:MM" → durationSec
const sessionLookup = shelterSessions as Record<string, number>;

function normalizeHebrew(s: string): string {
  return s.replace(/[\u0591-\u05C7]/g, '').replace(/["\s-]+/g, ' ').trim();
}

/**
 * Enrich alerts with real shelter durations from bundled shelter session data.
 * Returns the number of alerts enriched.
 */
export function enrichShelterTimes(alerts: Alert[]): number {
  let enriched = 0;

  for (const a of alerts) {
    const key = `${normalizeHebrew(a.cityName)}::${a.date}::${a.time}`;
    const duration = sessionLookup[key];
    if (duration !== undefined) {
      a.shelterTime = duration;
      enriched++;
    } else {
      // Try ±1 minute tolerance
      const ts = a.timestamp;
      for (const offset of [-60000, 60000]) {
        const altDate = new Date(ts + offset);
        const altTime = `${String(altDate.getHours()).padStart(2, '0')}:${String(altDate.getMinutes()).padStart(2, '0')}`;
        const altKey = `${normalizeHebrew(a.cityName)}::${a.date}::${altTime}`;
        const altDuration = sessionLookup[altKey];
        if (altDuration !== undefined) {
          a.shelterTime = altDuration;
          enriched++;
          break;
        }
      }
    }
  }

  // For alerts that weren't matched, use average of matched
  if (enriched > 0) {
    let totalMatched = 0;
    let countMatched = 0;
    for (const a of alerts) {
      if (a.shelterTime > 0) {
        totalMatched += a.shelterTime;
        countMatched++;
      }
    }
    const avgShelterSec = countMatched > 0 ? Math.round(totalMatched / countMatched) : 600;
    for (const a of alerts) {
      if (a.shelterTime === 0) {
        a.shelterTime = avgShelterSec;
      }
    }
  }

  return enriched;
}

/**
 * Merge overlapping shelter intervals and return total non-overlapping seconds.
 * Each alert becomes an interval [timestamp, timestamp + shelterTime*1000].
 */
export function mergedShelterSeconds(alerts: Alert[]): number {
  if (alerts.length === 0) return 0;
  const intervals: [number, number][] = alerts.map(a => [a.timestamp, a.timestamp + a.shelterTime * 1000]);
  intervals.sort((a, b) => a[0] - b[0]);
  let totalMs = 0;
  let [curStart, curEnd] = intervals[0];
  for (let i = 1; i < intervals.length; i++) {
    const [s, e] = intervals[i];
    if (s <= curEnd) {
      // Overlapping — extend
      if (e > curEnd) curEnd = e;
    } else {
      totalMs += curEnd - curStart;
      curStart = s;
      curEnd = e;
    }
  }
  totalMs += curEnd - curStart;
  return Math.round(totalMs / 1000);
}
