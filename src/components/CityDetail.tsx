import { useMemo } from 'react';
import { X, Clock, MapPin, Crosshair, Plane, AlertTriangle, Shield } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import type { Alert, CityStats } from '../types';
import { useLang } from '../i18n/LangContext';
import { t } from '../i18n/translations';
import { computeHourlyDistribution } from '../data/stats';
import { mergedShelterSeconds } from '../data/shelter';

interface CityDetailProps {
  city: CityStats;
  alerts: Alert[];
  onClose: () => void;
}

export default function CityDetail({ city, alerts, onClose }: CityDetailProps) {
  const { lang } = useLang();

  const cityAlerts = useMemo(
    () => alerts.filter(a => a.cityName === city.name),
    [alerts, city.name]
  );

  // Total accumulated shelter time for this city (merged overlapping intervals)
  const totalShelterSec = useMemo(() => mergedShelterSeconds(cityAlerts), [cityAlerts]);

  const shelterLabel = useMemo(() => {
    const s = totalShelterSec;
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (d > 0) return lang === 'he' ? `${d.toLocaleString()} ימים, ${h} שעות` : `${d.toLocaleString()}d ${h}h`;
    if (h > 0) return lang === 'he' ? `${h} שעות, ${m} דקות` : `${h}h ${m}m`;
    return lang === 'he' ? `${m} דקות` : `${m}m`;
  }, [totalShelterSec, lang]);

  const hourly = useMemo(() => computeHourlyDistribution(cityAlerts), [cityAlerts]);
  const hourLabels = hourly.map(h => ({ ...h, label: `${String(h.hour).padStart(2, '0')}:00` }));

  const recentAlerts = cityAlerts.slice(0, 30);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="relative w-full sm:max-w-md h-full bg-white shadow-2xl overflow-y-auto animate-slide-in">
        {/* Header */}
        <div className="sticky top-0 bg-white/95 backdrop-blur-sm border-b border-gray-100 p-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {lang === 'he' ? city.name : city.nameEn}
            </h2>
            <p className="text-xs text-gray-500">
              {lang === 'he' ? city.zone : city.zoneEn}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <div className="p-4 flex flex-col gap-4">
          {/* Stats cards */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-red-50 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-red-600 text-xs font-medium">
                <Crosshair className="w-3.5 h-3.5" />
                {t('totalRockets', lang)}
              </div>
              <div className="text-2xl font-bold text-red-700 mt-1">{city.rockets.toLocaleString()}</div>
            </div>
            <div className="bg-purple-50 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-purple-600 text-xs font-medium">
                <Plane className="w-3.5 h-3.5" />
                {t('totalDrones', lang)}
              </div>
              <div className="text-2xl font-bold text-purple-700 mt-1">{city.drones.toLocaleString()}</div>
            </div>
            <div className="bg-orange-50 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-orange-600 text-xs font-medium">
                <AlertTriangle className="w-3.5 h-3.5" />
                {t('totalWarnings', lang)}
              </div>
              <div className="text-2xl font-bold text-orange-700 mt-1">{city.warnings.toLocaleString()}</div>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-gray-600 text-xs font-medium">
                <Clock className="w-3.5 h-3.5" />
                {t('shelterTime', lang)}
              </div>
              <div className="text-2xl font-bold text-gray-700 mt-1">{city.shelterTime}{t('sec', lang)}</div>
            </div>
          </div>

          {/* Accumulated shelter time */}
          <div className="bg-emerald-50 rounded-lg p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center flex-shrink-0">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-xs text-emerald-700 font-medium">
                {lang === 'he' ? 'זמן מצטבר במקלט' : 'Total Time in Shelter'}
              </div>
              <div className="text-xl font-bold text-emerald-800">{shelterLabel}</div>
            </div>
          </div>

          {/* Total card */}
          <div className="bg-red-600 text-white rounded-lg p-4 flex items-center justify-between">
            <div>
              <div className="text-sm opacity-80">{t('totalAlerts', lang)}</div>
              <div className="text-3xl font-bold">{city.totalAlerts.toLocaleString()}</div>
            </div>
            <MapPin className="w-8 h-8 opacity-50" />
          </div>

          {/* Hourly distribution */}
          <div className="bg-white rounded-lg border border-gray-100 p-3">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">{t('alertsByHour', lang)}</h3>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={hourLabels}>
                <XAxis dataKey="label" tick={{ fontSize: 9 }} interval={3} />
                <YAxis tick={{ fontSize: 9 }} />
                <Tooltip />
                <Bar dataKey="rockets" stackId="a" fill="#ef4444" name={t('rockets', lang)} />
                <Bar dataKey="drones" stackId="a" fill="#a855f7" name={t('drones', lang)} />
                <Bar dataKey="warnings" stackId="a" fill="#f97316" name={t('warnings', lang)} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Recent alerts timeline */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-2">{t('alertTimeline', lang)}</h3>
            <div className="flex flex-col gap-1 max-h-60 overflow-y-auto">
              {recentAlerts.map((alert, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 text-xs py-1.5 px-2 rounded-lg hover:bg-gray-50"
                  dir="ltr"
                >
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{
                      backgroundColor: alert.type === 'rocket' ? '#ef4444' : alert.type === 'drone' ? '#a855f7' : '#f97316',
                    }}
                  />
                  <span className="text-gray-400 font-mono">{alert.date}</span>
                  <span className="text-gray-400 font-mono">{alert.time}</span>
                  <span className="text-gray-600">
                    {alert.type === 'rocket' ? '🚀' : alert.type === 'drone' ? '✈️' : '⚠️'}
                  </span>
                </div>
              ))}
              {cityAlerts.length > 30 && (
                <div className="text-xs text-gray-400 text-center py-2">
                  +{(cityAlerts.length - 30).toLocaleString()} more...
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
