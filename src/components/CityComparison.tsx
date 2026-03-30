import { useState, useMemo } from 'react';
import { X, Plus, Search } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area, Legend } from 'recharts';
import type { Alert, CityStats, HourCount } from '../types';
import { computeHourlyDistribution, computeDailyTimeline } from '../data/stats';
import { useLang } from '../i18n/LangContext';
import { t } from '../i18n/translations';

interface CityComparisonProps {
  alerts: Alert[];
  cityStats: CityStats[];
}

const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#8b5cf6'];

export default function CityComparison({ alerts, cityStats }: CityComparisonProps) {
  const { lang } = useLang();
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');

  const filteredCities = useMemo(() => {
    if (!search) return cityStats.slice(0, 20);
    const q = search.toLowerCase();
    return cityStats.filter(c =>
      c.name.includes(q) || c.nameEn.toLowerCase().includes(q)
    ).slice(0, 20);
  }, [cityStats, search]);

  const addCity = (name: string) => {
    if (selected.length < 5 && !selected.includes(name)) {
      setSelected([...selected, name]);
    }
  };

  const removeCity = (name: string) => {
    setSelected(selected.filter(n => n !== name));
  };

  // Compute per-city data
  const cityData = useMemo(() => {
    return selected.map((name, i) => {
      const cityAlerts = alerts.filter(a => a.cityName === name);
      const stats = cityStats.find(c => c.name === name);
      return {
        name,
        nameEn: stats?.nameEn || name,
        color: COLORS[i % COLORS.length],
        alerts: cityAlerts,
        hourly: computeHourlyDistribution(cityAlerts),
        daily: computeDailyTimeline(cityAlerts),
        total: cityAlerts.length,
        rockets: cityAlerts.filter(a => a.type === 'rocket').length,
        drones: cityAlerts.filter(a => a.type === 'drone').length,
        warnings: cityAlerts.filter(a => a.type === 'warning').length,
        shelterTime: stats?.shelterTime || 0,
      };
    });
  }, [selected, alerts, cityStats]);

  // Merged hourly chart data
  const hourlyComparison = useMemo(() => {
    return Array.from({ length: 24 }, (_, h) => {
      const row: Record<string, number | string> = { hour: `${h}:00` };
      for (const city of cityData) {
        const label = lang === 'he' ? city.name : city.nameEn;
        row[label] = city.hourly[h]?.count || 0;
      }
      return row;
    });
  }, [cityData, lang]);

  // Merged daily timeline
  const dailyComparison = useMemo(() => {
    const allDates = new Set<string>();
    for (const city of cityData) {
      for (const d of city.daily) allDates.add(d.date);
    }
    const dates = [...allDates].sort();

    // Aggregate to weekly if > 365 days
    if (dates.length > 365) {
      const weekMap = new Map<string, Record<string, number | string>>();
      for (const date of dates) {
        const d = new Date(date);
        const week = new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay());
        const weekKey = week.toISOString().slice(0, 10);
        if (!weekMap.has(weekKey)) {
          weekMap.set(weekKey, { date: weekKey });
        }
        const row = weekMap.get(weekKey)!;
        for (const city of cityData) {
          const label = lang === 'he' ? city.name : city.nameEn;
          const dayData = city.daily.find(dd => dd.date === date);
          row[label] = ((row[label] as number) || 0) + (dayData?.count || 0);
        }
      }
      return [...weekMap.values()].sort((a, b) => (a.date as string).localeCompare(b.date as string));
    }

    return dates.map(date => {
      const row: Record<string, number | string> = { date };
      for (const city of cityData) {
        const label = lang === 'he' ? city.name : city.nameEn;
        const dayData = city.daily.find(d => d.date === date);
        row[label] = dayData?.count || 0;
      }
      return row;
    });
  }, [cityData, lang]);

  return (
    <div className="space-y-4">
      {/* City selector */}
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="text-sm font-bold text-gray-800 mb-2">
          {lang === 'he' ? 'בחר עד 5 ערים להשוואה' : 'Select up to 5 cities to compare'}
        </h3>
        
        {/* Selected chips */}
        <div className="flex flex-wrap gap-2 mb-3">
          {cityData.map(city => (
            <span
              key={city.name}
              className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium text-white"
              style={{ backgroundColor: city.color }}
            >
              {lang === 'he' ? city.name : city.nameEn}
              <button onClick={() => removeCity(city.name)} className="hover:opacity-70">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>

        {/* Search + add */}
        {selected.length < 5 && (
          <div className="relative">
            <Search className="absolute start-2 top-2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={lang === 'he' ? 'חפש עיר...' : 'Search city...'}
              className="w-full ps-8 pe-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
            {search && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-40 overflow-y-auto">
                {filteredCities
                  .filter(c => !selected.includes(c.name))
                  .map(c => (
                    <button
                      key={c.name}
                      onClick={() => { addCity(c.name); setSearch(''); }}
                      className="w-full text-start px-3 py-1.5 text-sm hover:bg-red-50 flex justify-between"
                    >
                      <span>{lang === 'he' ? c.name : c.nameEn}</span>
                      <span className="text-gray-400">{c.totalAlerts.toLocaleString()}</span>
                    </button>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>

      {cityData.length === 0 && (
        <div className="text-center text-gray-400 py-12">
          <Plus className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">{lang === 'he' ? 'הוסף ערים להשוואה' : 'Add cities to compare'}</p>
        </div>
      )}

      {cityData.length > 0 && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2">
            {cityData.map(city => (
              <div
                key={city.name}
                className="bg-white rounded-lg shadow p-3 border-t-4"
                style={{ borderColor: city.color }}
              >
                <h4 className="text-xs font-bold truncate" style={{ color: city.color }}>
                  {lang === 'he' ? city.name : city.nameEn}
                </h4>
                <p className="text-xl font-bold text-gray-900">{city.total.toLocaleString()}</p>
                <div className="text-[10px] text-gray-400 space-y-0.5">
                  <div>🚀 {city.rockets.toLocaleString()}</div>
                  <div>✈️ {city.drones.toLocaleString()}</div>
                  <div>⚠️ {city.warnings.toLocaleString()}</div>
                  <div>🛡️ {city.shelterTime}{t('sec', lang)}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Hourly comparison chart */}
          <div className="bg-white rounded-lg shadow p-4">
            <h3 className="text-sm font-bold text-gray-800 mb-2">
              {lang === 'he' ? 'השוואת התפלגות שעתית' : 'Hourly Distribution Comparison'}
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={hourlyComparison}>
                <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {cityData.map(city => (
                  <Bar
                    key={city.name}
                    dataKey={lang === 'he' ? city.name : city.nameEn}
                    fill={city.color}
                    opacity={0.8}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Timeline comparison */}
          <div className="bg-white rounded-lg shadow p-4">
            <h3 className="text-sm font-bold text-gray-800 mb-2">
              {lang === 'he' ? 'השוואת ציר זמן' : 'Timeline Comparison'}
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={dailyComparison}>
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {cityData.map(city => (
                  <Area
                    key={city.name}
                    type="monotone"
                    dataKey={lang === 'he' ? city.name : city.nameEn}
                    stroke={city.color}
                    fill={city.color}
                    fillOpacity={0.15}
                    strokeWidth={1.5}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
