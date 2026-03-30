import { useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, CartesianGrid
} from 'recharts';
import { Crosshair, MapPin, Clock, AlertTriangle, Plane, Siren, Shield } from 'lucide-react';
import type { Alert, CityStats, HourCount } from '../types';
import { useLang } from '../i18n/LangContext';
import { t, getDayNames } from '../i18n/translations';
import {
  computeHourlyDistribution,
  computeDailyTimeline,
  computeDayOfWeekDistribution,
  computeTypeDistribution,
  getPeakHour,
} from '../data/stats';
import { mergedShelterSeconds } from '../data/shelter';

interface StatsPanelProps {
  alerts: Alert[];
  cityStats: CityStats[];
}

const COLORS = {
  rocket: '#ef4444',
  drone: '#a855f7',
  warning: '#f97316',
};

function StatCard({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: string | number; color: string }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex gap-3 items-center">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div className="min-w-0">
        <div className="text-xs text-gray-500 truncate">{label}</div>
        <div className="text-lg font-bold text-gray-900 truncate">{typeof value === 'number' ? value.toLocaleString() : value}</div>
      </div>
    </div>
  );
}

export default function StatsPanel({ alerts, cityStats }: StatsPanelProps) {
  const { lang } = useLang();
  const dayNames = getDayNames(lang);

  const hourly = useMemo(() => computeHourlyDistribution(alerts), [alerts]);
  const daily = useMemo(() => computeDailyTimeline(alerts), [alerts]);
  const dayOfWeek = useMemo(() => computeDayOfWeekDistribution(alerts, dayNames), [alerts, dayNames]);
  const typeDist = useMemo(() => computeTypeDistribution(alerts), [alerts]);
  const peakHour = useMemo(() => getPeakHour(hourly), [hourly]);

  const totalRockets = useMemo(() => alerts.filter(a => a.type === 'rocket').length, [alerts]);
  const totalDrones = useMemo(() => alerts.filter(a => a.type === 'drone').length, [alerts]);
  const totalWarnings = useMemo(() => alerts.filter(a => a.type === 'warning').length, [alerts]);
  const topCity = cityStats[0];

  // Total accumulated shelter time (merged overlapping intervals)
  const totalShelterSeconds = useMemo(() => mergedShelterSeconds(alerts), [alerts]);

  const shelterTimeLabel = useMemo(() => {
    const s = totalShelterSeconds;
    const days = Math.floor(s / 86400);
    const hours = Math.floor((s % 86400) / 3600);
    const mins = Math.floor((s % 3600) / 60);
    if (days > 0) {
      return lang === 'he'
        ? `${days.toLocaleString()} ימים, ${hours} שעות`
        : `${days.toLocaleString()}d ${hours}h`;
    }
    if (hours > 0) {
      return lang === 'he'
        ? `${hours} שעות, ${mins} דקות`
        : `${hours}h ${mins}m`;
    }
    return lang === 'he' ? `${mins} דקות` : `${mins}m`;
  }, [totalShelterSeconds, lang]);

  // Resample daily data to weekly for large datasets
  const timelineData = useMemo(() => {
    if (daily.length <= 90) return daily;
    // Aggregate to weekly
    const weeks: typeof daily = [];
    let current = { ...daily[0], count: 0, rockets: 0, drones: 0, warnings: 0 };
    for (let i = 0; i < daily.length; i++) {
      current.count += daily[i].count;
      current.rockets += daily[i].rockets;
      current.drones += daily[i].drones;
      current.warnings += daily[i].warnings;
      if ((i + 1) % 7 === 0 || i === daily.length - 1) {
        current.date = daily[i].date;
        weeks.push({ ...current });
        if (i + 1 < daily.length) {
          current = { ...daily[i + 1], count: 0, rockets: 0, drones: 0, warnings: 0 };
        }
      }
    }
    return weeks;
  }, [daily]);

  const typePieData = useMemo(() =>
    typeDist.map(d => ({
      ...d,
      label: d.type === 'rocket' ? t('rockets', lang)
        : d.type === 'drone' ? t('drones', lang)
        : t('warnings', lang),
    })), [typeDist, lang]);

  const topCitiesData = useMemo(() =>
    cityStats.slice(0, 20).map(c => ({
      name: lang === 'he' ? c.name : c.nameEn,
      total: c.totalAlerts,
      rockets: c.rockets,
      drones: c.drones,
      warnings: c.warnings,
    })).reverse(), [cityStats, lang]);

  // Precise per-city shelter time from alerts (merged overlapping intervals per city)
  const cityShelterMap = useMemo(() => {
    const byCity = new globalThis.Map<string, Alert[]>();
    for (const a of alerts) {
      if (!byCity.has(a.cityName)) byCity.set(a.cityName, []);
      byCity.get(a.cityName)!.push(a);
    }
    const m = new globalThis.Map<string, number>();
    for (const [name, cityAlerts] of byCity) {
      m.set(name, mergedShelterSeconds(cityAlerts));
    }
    return m;
  }, [alerts]);

  // Top cities by shelter time (hours)
  const topCitiesShelter = useMemo(() => {
    const entries = cityStats.map(c => ({
      name: lang === 'he' ? c.name : c.nameEn,
      totalSec: cityShelterMap.get(c.name) ?? 0,
    }));
    return entries
      .sort((a, b) => b.totalSec - a.totalSec)
      .slice(0, 15)
      .map(e => ({
        name: e.name,
        hours: +(e.totalSec / 3600).toFixed(1),
      }))
      .reverse();
  }, [cityStats, cityShelterMap, lang]);

  // Shelter time per day (minutes) — merged overlapping intervals per day
  const shelterPerDay = useMemo(() => {
    const byDay = new globalThis.Map<string, Alert[]>();
    for (const a of alerts) {
      if (!byDay.has(a.date)) byDay.set(a.date, []);
      byDay.get(a.date)!.push(a);
    }
    const entries = [...byDay.entries()]
      .map(([date, dayAlerts]) => ({ date, minutes: +(mergedShelterSeconds(dayAlerts) / 60).toFixed(1) }))
      .sort((a, b) => a.date.localeCompare(b.date));
    // Resample to weekly if too many days
    if (entries.length <= 90) return entries;
    const weeks: { date: string; minutes: number }[] = [];
    let acc = 0;
    for (let i = 0; i < entries.length; i++) {
      acc += entries[i].minutes;
      if ((i + 1) % 7 === 0 || i === entries.length - 1) {
        weeks.push({ date: entries[i].date, minutes: +acc.toFixed(1) });
        acc = 0;
      }
    }
    return weeks;
  }, [alerts]);

  // Average shelter time per weekday (merged overlapping intervals per actual date, then grouped by weekday)
  const shelterPerWeekday = useMemo(() => {
    // First compute merged shelter seconds per calendar date
    const byDate = new globalThis.Map<string, Alert[]>();
    for (const a of alerts) {
      if (!byDate.has(a.date)) byDate.set(a.date, []);
      byDate.get(a.date)!.push(a);
    }
    const totals = Array(7).fill(0);
    const dayCounts = Array(7).fill(0);
    for (const [date, dayAlerts] of byDate) {
      const dow = new Date(dayAlerts[0].timestamp).getDay();
      totals[dow] += mergedShelterSeconds(dayAlerts);
      dayCounts[dow]++;
    }
    return dayNames.map((label, i) => ({
      day: i,
      label,
      avgMinutes: dayCounts[i] > 0 ? +((totals[i] / dayCounts[i]) / 60).toFixed(2) : 0,
      totalMinutes: +(totals[i] / 60).toFixed(1),
    }));
  }, [alerts, dayNames]);

  const hourLabels = useMemo(() =>
    hourly.map(h => ({ ...h, label: `${String(h.hour).padStart(2, '0')}:00` })), [hourly]);

  return (
    <div className="flex flex-col gap-4 overflow-y-auto max-h-[calc(100vh-120px)] pb-4">
      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={Siren} label={t('totalAlerts', lang)} value={alerts.length} color="bg-red-600" />
        <StatCard icon={MapPin} label={t('totalCities', lang)} value={cityStats.length} color="bg-blue-600" />
        <StatCard icon={Crosshair} label={t('totalRockets', lang)} value={totalRockets} color="bg-red-500" />
        <StatCard icon={Plane} label={t('totalDrones', lang)} value={totalDrones} color="bg-purple-500" />
        <StatCard icon={AlertTriangle} label={t('totalWarnings', lang)} value={totalWarnings} color="bg-orange-500" />
        <StatCard icon={Shield} label={lang === 'he' ? 'זמן מצטבר במקלט' : 'Time in Shelter'} value={shelterTimeLabel} color="bg-emerald-600" />
        <StatCard icon={Clock} label={t('peakHour', lang)} value={`${String(peakHour).padStart(2, '0')}:00`} color="bg-gray-600" />
        <StatCard icon={MapPin} label={t('topCity', lang)} value={topCity ? (lang === 'he' ? topCity.name : topCity.nameEn) : '-'} color="bg-rose-600" />
        <StatCard icon={MapPin} label={t('topZone', lang)} value={topCity ? (lang === 'he' ? topCity.zone : topCity.zoneEn) : '-'} color="bg-indigo-600" />
      </div>

      {/* Charts grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Hourly distribution */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">{t('alertsByHour', lang)}</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={hourLabels}>
              <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={2} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="rockets" stackId="a" fill={COLORS.rocket} name={t('rockets', lang)} />
              <Bar dataKey="drones" stackId="a" fill={COLORS.drone} name={t('drones', lang)} />
              <Bar dataKey="warnings" stackId="a" fill={COLORS.warning} name={t('warnings', lang)} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Day of week */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">{t('alertsByDay', lang)}</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={dayOfWeek}>
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#ef4444" radius={[4, 4, 0, 0]} name={t('totalAlerts', lang)} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Timeline */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 md:col-span-2">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">{t('alertsOverTime', lang)}</h3>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={timelineData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 9 }} interval={Math.max(1, Math.floor(timelineData.length / 12))} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Area type="monotone" dataKey="rockets" stackId="1" stroke={COLORS.rocket} fill={COLORS.rocket} fillOpacity={0.6} name={t('rockets', lang)} />
              <Area type="monotone" dataKey="drones" stackId="1" stroke={COLORS.drone} fill={COLORS.drone} fillOpacity={0.6} name={t('drones', lang)} />
              <Area type="monotone" dataKey="warnings" stackId="1" stroke={COLORS.warning} fill={COLORS.warning} fillOpacity={0.6} name={t('warnings', lang)} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Top cities */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">{t('topCities', lang)}</h3>
          <ResponsiveContainer width="100%" height={450}>
            <BarChart data={topCitiesData} layout="vertical">
              <XAxis type="number" tick={{ fontSize: 10 }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={100} />
              <Tooltip />
              <Bar dataKey="rockets" stackId="a" fill={COLORS.rocket} name={t('rockets', lang)} />
              <Bar dataKey="drones" stackId="a" fill={COLORS.drone} name={t('drones', lang)} />
              <Bar dataKey="warnings" stackId="a" fill={COLORS.warning} name={t('warnings', lang)} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Type distribution pie */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">{lang === 'he' ? 'זמן במקלט לפי עיר (שעות)' : 'Shelter Time by City (hours)'}</h3>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={topCitiesShelter} layout="vertical">
              <XAxis type="number" tick={{ fontSize: 10 }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={100} />
              <Tooltip
                formatter={(v: any) => [`${Number(v).toLocaleString()} ${lang === 'he' ? 'שעות' : 'hours'}`, '']}
              />
              <Bar dataKey="hours" fill="#10b981" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Type distribution pie (original) */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">{t('alertTypeDistribution', lang)}</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={typePieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                dataKey="count"
                nameKey="label"
                label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {typePieData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          {/* Legend below pie */}
          <div className="flex justify-center gap-4 mt-2 text-xs">
            {typePieData.map(d => (
              <span key={d.type} className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: d.color }} />
                {d.label}: {d.count.toLocaleString()}
              </span>
            ))}
          </div>
        </div>

        {/* Hour x DayOfWeek heatmap grid */}
        <HeatmapGrid alerts={alerts} />

        {/* Shelter time per day */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 md:col-span-2">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">
            {lang === 'he' ? 'זמן במקלט לפי יום (דקות)' : 'Shelter Time per Day (minutes)'}
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={shelterPerDay}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 9 }} interval={Math.max(1, Math.floor(shelterPerDay.length / 12))} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip
                labelFormatter={(l: any) => String(l)}
                formatter={(v: any) => [`${Number(v).toLocaleString()} ${lang === 'he' ? 'דקות' : 'min'}`, '']}
              />
              <Area type="monotone" dataKey="minutes" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Average shelter time per weekday */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">
            {lang === 'he' ? 'ממוצע זמן מקלט לפי יום בשבוע (דקות)' : 'Avg Shelter Time per Weekday (min)'}
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={shelterPerWeekday}>
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip
                formatter={(v: any) => [`${Number(v).toFixed(2)} ${lang === 'he' ? 'דקות' : 'min'}`, '']}
              />
              <Bar dataKey="avgMinutes" fill="#10b981" radius={[4, 4, 0, 0]} name={lang === 'he' ? 'ממוצע דקות' : 'Avg minutes'} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function HeatmapGrid({ alerts }: { alerts: Alert[] }) {
  const { lang } = useLang();
  const dayNames = getDayNames(lang);

  const grid = useMemo(() => {
    const g: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
    let max = 0;
    for (const a of alerts) {
      const d = new Date(a.timestamp);
      const day = d.getDay();
      const hour = parseInt(a.time.split(':')[0], 10);
      if (hour >= 0 && hour < 24) {
        g[day][hour]++;
        if (g[day][hour] > max) max = g[day][hour];
      }
    }
    return { data: g, max };
  }, [alerts]);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">{t('hourlyHeatmap', lang)}</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs" dir="ltr">
          <thead>
            <tr>
              <th className="w-16" />
              {Array.from({ length: 24 }, (_, i) => (
                <th key={i} className="px-0.5 py-1 text-gray-400 font-normal text-center" style={{ minWidth: 20 }}>
                  {String(i).padStart(2, '0')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.data.map((row, dayIdx) => (
              <tr key={dayIdx}>
                <td className="text-gray-600 pe-2 text-end font-medium">{dayNames[dayIdx]}</td>
                {row.map((count, hourIdx) => {
                  const intensity = grid.max > 0 ? count / grid.max : 0;
                  return (
                    <td key={hourIdx} className="p-0.5">
                      <div
                        className="w-full aspect-square rounded-sm"
                        style={{
                          backgroundColor: count === 0
                            ? '#f3f4f6'
                            : `rgba(239, 68, 68, ${0.15 + intensity * 0.85})`,
                          minWidth: 16,
                          minHeight: 16,
                        }}
                        title={`${dayNames[dayIdx]} ${String(hourIdx).padStart(2, '0')}:00 — ${count} ${t('alerts', lang)}`}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
