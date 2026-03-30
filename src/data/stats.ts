import type { Alert, AlertType, CityStats, ZoneStats, HourCount, DailyCount, DayOfWeekCount } from '../types';

export function computeCityStats(alerts: Alert[]): CityStats[] {
  const map = new Map<string, CityStats>();

  for (const a of alerts) {
    let stats = map.get(a.cityName);
    if (!stats) {
      stats = {
        name: a.cityName,
        nameEn: a.cityNameEn,
        lat: a.lat,
        lng: a.lng,
        zone: a.zone,
        zoneEn: a.zoneEn,
        totalAlerts: 0,
        rockets: 0,
        drones: 0,
        warnings: 0,
        shelterTime: a.countdown,
      };
      map.set(a.cityName, stats);
    }
    stats.totalAlerts++;
    if (a.type === 'rocket') stats.rockets++;
    else if (a.type === 'drone') stats.drones++;
    else stats.warnings++;
  }

  return [...map.values()].sort((a, b) => b.totalAlerts - a.totalAlerts);
}

export function computeZoneStats(alerts: Alert[]): ZoneStats[] {
  const map = new Map<string, ZoneStats & { cityNames: Set<string> }>();

  for (const a of alerts) {
    const key = a.zone || 'unknown';
    let stats = map.get(key);
    if (!stats) {
      stats = {
        name: a.zone,
        nameEn: a.zoneEn,
        totalAlerts: 0,
        rockets: 0,
        drones: 0,
        warnings: 0,
        cities: 0,
        cityNames: new Set(),
      };
      map.set(key, stats);
    }
    stats.totalAlerts++;
    stats.cityNames.add(a.cityName);
    if (a.type === 'rocket') stats.rockets++;
    else if (a.type === 'drone') stats.drones++;
    else stats.warnings++;
  }

  return [...map.values()]
    .map(({ cityNames, ...rest }) => ({ ...rest, cities: cityNames.size }))
    .sort((a, b) => b.totalAlerts - a.totalAlerts);
}

export function computeHourlyDistribution(alerts: Alert[]): HourCount[] {
  const hours: HourCount[] = Array.from({ length: 24 }, (_, i) => ({
    hour: i,
    count: 0,
    rockets: 0,
    drones: 0,
    warnings: 0,
  }));

  for (const a of alerts) {
    const h = parseInt(a.time.split(':')[0], 10);
    if (h >= 0 && h < 24) {
      hours[h].count++;
      if (a.type === 'rocket') hours[h].rockets++;
      else if (a.type === 'drone') hours[h].drones++;
      else hours[h].warnings++;
    }
  }

  return hours;
}

export function computeDailyTimeline(alerts: Alert[]): DailyCount[] {
  const map = new Map<string, DailyCount>();

  for (const a of alerts) {
    let day = map.get(a.date);
    if (!day) {
      day = { date: a.date, count: 0, rockets: 0, drones: 0, warnings: 0 };
      map.set(a.date, day);
    }
    day.count++;
    if (a.type === 'rocket') day.rockets++;
    else if (a.type === 'drone') day.drones++;
    else day.warnings++;
  }

  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function computeDayOfWeekDistribution(alerts: Alert[], dayNames: string[]): DayOfWeekCount[] {
  const counts = Array.from({ length: 7 }, (_, i) => ({
    day: i,
    label: dayNames[i],
    count: 0,
  }));

  for (const a of alerts) {
    const d = new Date(a.timestamp);
    counts[d.getDay()].count++;
  }

  return counts;
}

export function computeTypeDistribution(alerts: Alert[]): { type: AlertType; label: string; count: number; color: string }[] {
  let rockets = 0, drones = 0, warnings = 0;
  for (const a of alerts) {
    if (a.type === 'rocket') rockets++;
    else if (a.type === 'drone') drones++;
    else warnings++;
  }
  return [
    { type: 'rocket', label: 'Rockets', count: rockets, color: '#ef4444' },
    { type: 'drone', label: 'Drones', count: drones, color: '#a855f7' },
    { type: 'warning', label: 'Warnings', count: warnings, color: '#f97316' },
  ];
}

export function filterAlerts(
  alerts: Alert[],
  dateFrom: string | null,
  dateTo: string | null,
  types: AlertType[],
  zones: string[],
  searchQuery: string,
): Alert[] {
  return alerts.filter(a => {
    if (dateFrom && a.date < dateFrom) return false;
    if (dateTo && a.date > dateTo) return false;
    if (types.length > 0 && !types.includes(a.type)) return false;
    if (zones.length > 0 && !zones.includes(a.zone)) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!a.cityName.includes(q) && !a.cityNameEn.toLowerCase().includes(q)) return false;
    }
    return true;
  });
}

export function getPeakHour(hourly: HourCount[]): number {
  let max = 0;
  let peak = 0;
  for (const h of hourly) {
    if (h.count > max) {
      max = h.count;
      peak = h.hour;
    }
  }
  return peak;
}

export function getUniqueZones(alerts: Alert[]): { name: string; nameEn: string }[] {
  const map = new Map<string, string>();
  for (const a of alerts) {
    if (a.zone && !map.has(a.zone)) {
      map.set(a.zone, a.zoneEn);
    }
  }
  return [...map.entries()]
    .map(([name, nameEn]) => ({ name, nameEn }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
