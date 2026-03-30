/**
 * Pre-fetch shelter session data from oref-map.org for all dates in our events range.
 * Outputs a JSON lookup map: { "normalizedCity::date::HH:MM": durationSec }
 * 
 * Usage: node scripts/fetch-shelter.mjs
 */

const OREF_MAP_API = 'https://oref-map.org/api/day-history';

const ALERT_CATEGORIES = new Set([
  'ירי רקטות וטילים',
  'חדירת כלי טיס עוין',
]);
const EVENT_ENDED = 'האירוע הסתיים';

function normalizeHebrew(s) {
  return s.replace(/[\u0591-\u05C7]/g, '').replace(/["\s-]+/g, ' ').trim();
}

async function fetchDayHistory(date) {
  const resp = await fetch(`${OREF_MAP_API}?date=${date}`);
  if (!resp.ok) throw new Error(`Failed to fetch ${date}: ${resp.status}`);
  return resp.json();
}

function computeShelterSessions(dayData) {
  const byCity = new Map();
  for (const entry of dayData) {
    if (!byCity.has(entry.data)) byCity.set(entry.data, []);
    byCity.get(entry.data).push(entry);
  }

  const sessions = [];

  for (const [city, entries] of byCity) {
    const alerts = entries
      .filter(e => ALERT_CATEGORIES.has(e.category_desc))
      .map(e => ({ ...e, ts: new Date(e.alertDate).getTime() }))
      .sort((a, b) => a.ts - b.ts);

    const ended = entries
      .filter(e => e.category_desc === EVENT_ENDED)
      .map(e => ({ ...e, ts: new Date(e.alertDate).getTime() }))
      .sort((a, b) => a.ts - b.ts);

    if (alerts.length === 0 || ended.length === 0) continue;

    let alertIdx = 0;
    for (const end of ended) {
      let sessionStart = null;
      while (alertIdx < alerts.length && alerts[alertIdx].ts < end.ts) {
        if (sessionStart === null) sessionStart = alerts[alertIdx].ts;
        alertIdx++;
      }
      if (sessionStart !== null) {
        const durationSec = (end.ts - sessionStart) / 1000;
        if (durationSec >= 60 && durationSec <= 10800) {
          sessions.push({ city, alertTime: sessionStart, durationSec });
        }
      }
    }
  }

  return sessions;
}

// Generate all dates from 2026-02-28 to 2026-03-30
function generateDates() {
  const dates = [];
  const start = new Date(2026, 1, 28); // Feb 28
  const end = new Date(2026, 2, 30);   // Mar 30
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    dates.push(`${y}-${m}-${day}`);
  }
  return dates;
}

async function main() {
  const dates = generateDates();
  console.log(`Fetching shelter data for ${dates.length} dates...`);

  const lookup = {};
  let totalSessions = 0;
  const BATCH = 6;

  for (let i = 0; i < dates.length; i += BATCH) {
    const batch = dates.slice(i, i + BATCH);
    const results = await Promise.all(batch.map(async (date) => {
      try {
        const data = await fetchDayHistory(date);
        return { date, data };
      } catch (e) {
        console.warn(`  Failed ${date}: ${e.message}`);
        return { date, data: [] };
      }
    }));

    for (const { date, data } of results) {
      if (data.length === 0) continue;
      const sessions = computeShelterSessions(data);
      for (const s of sessions) {
        const normCity = normalizeHebrew(s.city);
        const d = new Date(s.alertTime);
        const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const timeStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        const key = `${normCity}::${dateStr}::${timeStr}`;
        lookup[key] = Math.round(s.durationSec);
        totalSessions++;
      }
    }

    console.log(`  Processed ${Math.min(i + BATCH, dates.length)}/${dates.length} dates (${totalSessions} sessions so far)`);
  }

  // Write output
  const outPath = new URL('../src/data/shelter-sessions.json', import.meta.url);
  const fs = await import('fs');
  fs.writeFileSync(outPath, JSON.stringify(lookup, null, 0));
  console.log(`\nDone! ${totalSessions} shelter sessions written to src/data/shelter-sessions.json (${(fs.statSync(outPath).size / 1024).toFixed(1)} KB)`);
}

main().catch(e => { console.error(e); process.exit(1); });
