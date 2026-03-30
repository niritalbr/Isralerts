import { useState, useMemo } from 'react';
import { ArrowUpDown } from 'lucide-react';
import type { Alert, CityStats } from '../types';
import { useLang } from '../i18n/LangContext';
import { t } from '../i18n/translations';
import { flyToCity } from './AlertMap';
import { mergedShelterSeconds } from '../data/shelter';

interface CityTableProps {
  cityStats: CityStats[];
  alerts: Alert[];
  onCityClick?: (city: CityStats) => void;
}

type SortKey = 'name' | 'zone' | 'totalAlerts' | 'rockets' | 'drones' | 'warnings' | 'shelterTime' | 'accumulatedShelter';

function formatDuration(sec: number, lang: string): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return lang === 'he' ? `${h} שע׳ ${m} ד׳` : `${h}h ${m}m`;
  return lang === 'he' ? `${m} דקות` : `${m}m`;
}

export default function CityTable({ cityStats, alerts, onCityClick }: CityTableProps) {
  const { lang } = useLang();
  const [sortKey, setSortKey] = useState<SortKey>('totalAlerts');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);
  const pageSize = 50;

  // Pre-compute merged shelter seconds per city
  const cityShelterMap = useMemo(() => {
    const byCity = new Map<string, Alert[]>();
    for (const a of alerts) {
      if (!byCity.has(a.cityName)) byCity.set(a.cityName, []);
      byCity.get(a.cityName)!.push(a);
    }
    const m = new Map<string, number>();
    for (const [name, cityAlerts] of byCity) {
      m.set(name, mergedShelterSeconds(cityAlerts));
    }
    return m;
  }, [alerts]);

  const sorted = useMemo(() => {
    const arr = [...cityStats];
    arr.sort((a, b) => {
      if (sortKey === 'accumulatedShelter') {
        const cmp = (cityShelterMap.get(a.name) ?? 0) - (cityShelterMap.get(b.name) ?? 0);
        return sortDir === 'desc' ? -cmp : cmp;
      }
      let cmp: number;
      switch (sortKey) {
        case 'name':
          cmp = (lang === 'he' ? a.name : a.nameEn).localeCompare(lang === 'he' ? b.name : b.nameEn);
          break;
        case 'zone':
          cmp = (lang === 'he' ? a.zone : a.zoneEn).localeCompare(lang === 'he' ? b.zone : b.zoneEn);
          break;
        default:
          cmp = (a[sortKey] as number) - (b[sortKey] as number);
      }
      return sortDir === 'desc' ? -cmp : cmp;
    });
    return arr;
  }, [cityStats, sortKey, sortDir, lang]);

  const paged = useMemo(() => sorted.slice(page * pageSize, (page + 1) * pageSize), [sorted, page]);
  const totalPages = Math.ceil(sorted.length / pageSize);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
    setPage(0);
  }

  function handleCityClick(city: CityStats) {
    flyToCity(city.lat, city.lng);
    onCityClick?.(city);
  }

  const columns: { key: SortKey; label: string; className?: string; hideOnMobile?: boolean }[] = [
    { key: 'name', label: t('city', lang), className: 'text-start' },
    { key: 'zone', label: t('zone', lang), className: 'text-start', hideOnMobile: true },
    { key: 'totalAlerts', label: t('total', lang) },
    { key: 'rockets', label: t('rockets', lang) },
    { key: 'drones', label: t('drones', lang), hideOnMobile: true },
    { key: 'warnings', label: t('warnings', lang), hideOnMobile: true },
    { key: 'shelterTime', label: t('shelterTime', lang) },
    { key: 'accumulatedShelter', label: t('accumulatedShelter', lang) },
  ];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-4 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-gray-700">
          {t('cityStats', lang)} ({cityStats.length.toLocaleString()})
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm" dir="ltr">
          <thead>
            <tr className="bg-gray-50">
              <th className="px-3 py-2 text-start text-xs font-medium text-gray-500">#</th>
              {columns.map(col => (
                <th
                  key={col.key}
                  onClick={() => toggleSort(col.key)}
                  className={`px-3 py-2 text-xs font-medium text-gray-500 cursor-pointer hover:text-gray-800 select-none ${col.className || 'text-center'} ${col.hideOnMobile ? 'hidden sm:table-cell' : ''}`}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.label}
                    <ArrowUpDown className="w-3 h-3 opacity-40" />
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paged.map((city, idx) => (
              <tr
                key={city.name}
                onClick={() => handleCityClick(city)}
                className="border-t border-gray-50 hover:bg-red-50/40 cursor-pointer transition-colors"
              >
                <td className="px-3 py-2 text-xs text-gray-400">{page * pageSize + idx + 1}</td>
                <td className="px-3 py-2 font-medium text-gray-900 whitespace-nowrap">
                  {lang === 'he' ? city.name : city.nameEn}
                </td>
                <td className="px-3 py-2 text-gray-600 whitespace-nowrap hidden sm:table-cell">
                  {lang === 'he' ? city.zone : city.zoneEn}
                </td>
                <td className="px-3 py-2 text-center font-bold text-gray-900">{city.totalAlerts.toLocaleString()}</td>
                <td className="px-3 py-2 text-center text-red-600">{city.rockets.toLocaleString()}</td>
                <td className="px-3 py-2 text-center text-purple-600 hidden sm:table-cell">{city.drones.toLocaleString()}</td>
                <td className="px-3 py-2 text-center text-orange-600 hidden sm:table-cell">{city.warnings.toLocaleString()}</td>
                <td className="px-3 py-2 text-center text-gray-500">{city.shelterTime}{t('sec', lang)}</td>
                <td className="px-3 py-2 text-center text-emerald-600 whitespace-nowrap">{formatDuration(cityShelterMap.get(city.name) ?? 0, lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 p-3 border-t border-gray-100 text-sm" dir="ltr">
          <button
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
            className="px-3 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            ←
          </button>
          <span className="text-gray-500">
            {page + 1} / {totalPages}
          </span>
          <button
            onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            className="px-3 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            →
          </button>
        </div>
      )}
    </div>
  );
}
