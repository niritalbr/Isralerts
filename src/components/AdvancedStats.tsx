import { useMemo, useState } from 'react';
import { TrendingUp, Zap, Shield, Users, Calendar, Target } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell, ReferenceLine } from 'recharts';
import type { Alert, CityStats, Salvo, EscalationPeriod, MilitaryOperation } from '../types';
import { detectSalvos, detectEscalations, computeSirenRatio, getPeakDay } from '../data/analytics';
import { OPERATIONS } from '../data/operations';
import { useLang } from '../i18n/LangContext';
import { t } from '../i18n/translations';

interface AdvancedStatsProps {
  alerts: Alert[];
  cityStats: CityStats[];
  populationData?: Map<string, { population: number; alertsPerCapita: number }>;
}

export default function AdvancedStats({ alerts, cityStats, populationData }: AdvancedStatsProps) {
  const { lang } = useLang();
  const [activeSection, setActiveSection] = useState<string>('salvos');

  const salvos = useMemo(() => detectSalvos(alerts), [alerts]);
  const escalations = useMemo(() => detectEscalations(alerts), [alerts]);
  const sirenData = useMemo(() => computeSirenRatio(cityStats, alerts), [cityStats, alerts]);
  const peakDay = useMemo(() => getPeakDay(alerts), [alerts]);

  // Top salvos
  const topSalvos = salvos.slice(0, 15);

  // Escalation chart data (sample every 7 days for performance)
  const escalationChart = useMemo(() => {
    if (escalations.length === 0) return [];
    const step = Math.max(1, Math.floor(escalations.length / 500));
    return escalations
      .filter((_, i) => i % step === 0)
      .map(e => ({
        date: e.date,
        count: e.count,
        avg: e.avg30d,
        zScore: e.zScore,
        isEsc: e.isEscalation,
      }));
  }, [escalations]);

  // Escalation periods (grouped consecutive days)
  const escalationPeriods = useMemo(() => {
    const periods: { start: string; end: string; maxZ: number; totalAlerts: number }[] = [];
    let current: EscalationPeriod[] = [];

    for (const e of escalations) {
      if (e.isEscalation) {
        current.push(e);
      } else if (current.length > 0) {
        periods.push({
          start: current[0].date,
          end: current[current.length - 1].date,
          maxZ: Math.max(...current.map(c => c.zScore)),
          totalAlerts: current.reduce((s, c) => s + c.count, 0),
        });
        current = [];
      }
    }
    if (current.length > 0) {
      periods.push({
        start: current[0].date,
        end: current[current.length - 1].date,
        maxZ: Math.max(...current.map(c => c.zScore)),
        totalAlerts: current.reduce((s, c) => s + c.count, 0),
      });
    }

    return periods.sort((a, b) => b.totalAlerts - a.totalAlerts).slice(0, 10);
  }, [escalations]);

  // Per-capita ranking
  const perCapitaRanking = useMemo(() => {
    if (!populationData || populationData.size === 0) return [];
    return cityStats
      .filter(c => populationData.has(c.name))
      .map(c => {
        const pop = populationData.get(c.name)!;
        return {
          name: c.name,
          nameEn: c.nameEn,
          population: pop.population,
          alerts: c.totalAlerts,
          perCapita: pop.alertsPerCapita,
          per1000: pop.alertsPerCapita * 1000,
        };
      })
      .sort((a, b) => b.perCapita - a.perCapita)
      .slice(0, 20);
  }, [cityStats, populationData]);

  // Siren ratio top 20
  const topSirenRatio = useMemo(() => {
    return sirenData
      .filter(c => c.totalAlerts >= 10)
      .sort((a, b) => b.sirenRatio - a.sirenRatio)
      .slice(0, 20);
  }, [sirenData]);

  // Operations summary
  const operationStats = useMemo(() => {
    return OPERATIONS.map(op => {
      const opAlerts = alerts.filter(a => a.date >= op.startDate && a.date <= op.endDate);
      const days = Math.max(1, Math.ceil(
        (new Date(op.endDate).getTime() - new Date(op.startDate).getTime()) / (24 * 60 * 60 * 1000)
      ));
      const cities = new Set(opAlerts.map(a => a.cityName));
      return {
        ...op,
        alertCount: opAlerts.length,
        days,
        avgPerDay: Math.round(opAlerts.length / days),
        cities: cities.size,
      };
    }).filter(op => op.alertCount > 0);
  }, [alerts]);

  const sections = [
    { key: 'salvos', icon: Zap, label: lang === 'he' ? 'מטחים' : 'Salvos' },
    { key: 'escalation', icon: TrendingUp, label: lang === 'he' ? 'הסלמות' : 'Escalations' },
    { key: 'operations', icon: Target, label: lang === 'he' ? 'מבצעים' : 'Operations' },
    { key: 'percapita', icon: Users, label: lang === 'he' ? 'לנפש' : 'Per Capita' },
    { key: 'sirenratio', icon: Calendar, label: lang === 'he' ? 'ימי צפירה' : 'Siren Days' },
  ];

  return (
    <div className="space-y-4">
      {/* Section tabs */}
      <div className="flex flex-wrap gap-1.5">
        {sections.map(({ key, icon: Icon, label }) => (
          <button
            key={key}
            onClick={() => setActiveSection(key)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeSection === key
                ? 'bg-red-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-100 shadow-sm'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Quick stats banner */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <StatCard
          icon={<Zap className="w-4 h-4 text-yellow-600" />}
          label={lang === 'he' ? 'מטחים סה"כ' : 'Total Salvos'}
          value={salvos.length.toLocaleString()}
          sub={lang === 'he' ? `גדול ביותר: ${topSalvos[0]?.size || 0} התרעות` : `Largest: ${topSalvos[0]?.size || 0} alerts`}
        />
        <StatCard
          icon={<TrendingUp className="w-4 h-4 text-red-600" />}
          label={lang === 'he' ? 'ימי הסלמה' : 'Escalation Days'}
          value={escalations.filter(e => e.isEscalation).length.toLocaleString()}
          sub={lang === 'he' ? `מתוך ${escalations.length} ימים` : `out of ${escalations.length} days`}
        />
        <StatCard
          icon={<Calendar className="w-4 h-4 text-blue-600" />}
          label={lang === 'he' ? 'יום שיא' : 'Peak Day'}
          value={peakDay?.date || '-'}
          sub={peakDay ? `${peakDay.count.toLocaleString()} ${lang === 'he' ? 'התרעות' : 'alerts'}` : ''}
        />
        <StatCard
          icon={<Shield className="w-4 h-4 text-green-600" />}
          label={lang === 'he' ? 'מבצעים' : 'Operations'}
          value={operationStats.length.toString()}
          sub={lang === 'he' ? 'תועדו בנתונים' : 'recorded in data'}
        />
      </div>

      {/* ── Salvos Section ── */}
      {activeSection === 'salvos' && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-gray-800">
            {lang === 'he' ? 'מטחים גדולים (3+ התרעות בפרק של 2 דקות)' : 'Major Salvos (3+ alerts within 2 min)'}
          </h3>
          <div className="space-y-2">
            {topSalvos.map((salvo, i) => (
              <div key={i} className="bg-white rounded-lg shadow-sm p-3 border-s-4 border-yellow-500">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-lg font-bold text-gray-900">{salvo.size}</span>
                    <span className="text-xs text-gray-400 ms-1">{lang === 'he' ? 'התרעות' : 'alerts'}</span>
                  </div>
                  <span className="text-xs text-gray-500">
                    {new Date(salvo.startTime).toLocaleString(lang === 'he' ? 'he-IL' : 'en-US', {
                      month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
                    })}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1 mt-1">
                  {salvo.cities.slice(0, 8).map(c => (
                    <span key={c} className="text-[10px] bg-gray-100 rounded px-1.5 py-0.5">{c}</span>
                  ))}
                  {salvo.cities.length > 8 && (
                    <span className="text-[10px] text-gray-400">+{salvo.cities.length - 8}</span>
                  )}
                </div>
                <div className="text-[10px] text-gray-400 mt-1">
                  {lang === 'he' ? 'פריסה:' : 'Spread:'} {salvo.spreadKm} {lang === 'he' ? 'ק"מ' : 'km'}
                  {' · '}{salvo.zones.length} {lang === 'he' ? 'אזורים' : 'zones'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Escalation Section ── */}
      {activeSection === 'escalation' && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-gray-800">
            {lang === 'he' ? 'זיהוי הסלמות (z-score ≥ 2 מעל ממוצע 30 יום)' : 'Escalation Detection (z-score ≥ 2 above 30-day avg)'}
          </h3>
          
          {/* Escalation chart */}
          <div className="bg-white rounded-lg shadow p-3">
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={escalationChart}>
                <XAxis dataKey="date" tick={{ fontSize: 9 }} />
                <YAxis tick={{ fontSize: 9 }} />
                <Tooltip
                  labelFormatter={(l) => l}
                  formatter={(v: any, name: any) => [
                    Number(v).toLocaleString(),
                    name === 'count' ? (lang === 'he' ? 'התרעות' : 'Alerts')
                      : name === 'avg' ? (lang === 'he' ? 'ממוצע 30 יום' : '30-day avg')
                      : name,
                  ]}
                />
                <Area type="monotone" dataKey="avg" stroke="#94a3b8" fill="#f1f5f9" strokeDasharray="4 2" />
                <Area type="monotone" dataKey="count" stroke="#ef4444" fill="#fef2f2" />
                <ReferenceLine y={0} stroke="#e5e7eb" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Top escalation periods */}
          <h4 className="text-xs font-bold text-gray-700 mt-3">
            {lang === 'he' ? 'תקופות הסלמה משמעותיות' : 'Significant Escalation Periods'}
          </h4>
          <div className="space-y-1.5">
            {escalationPeriods.map((p, i) => {
              const op = OPERATIONS.find(o => p.start >= o.startDate && p.start <= o.endDate);
              return (
                <div key={i} className="flex items-center flex-wrap gap-2 sm:gap-3 bg-white rounded p-2 shadow-sm text-xs">
                  <span className="font-mono text-gray-500 w-full sm:w-48">{p.start} → {p.end}</span>
                  <span className="font-bold text-red-600">{p.totalAlerts.toLocaleString()}</span>
                  <span className="text-gray-400">z={p.maxZ.toFixed(1)}</span>
                  {op && (
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-medium"
                      style={{ backgroundColor: op.color + '22', color: op.color }}
                    >
                      {lang === 'he' ? op.nameHe : op.nameEn}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Operations Section ── */}
      {activeSection === 'operations' && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-gray-800">
            {lang === 'he' ? 'מבצעים צבאיים' : 'Military Operations'}
          </h3>
          
          {/* Operations bar chart */}
          <div className="bg-white rounded-lg shadow p-3">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={operationStats} layout="vertical">
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis
                  dataKey={lang === 'he' ? 'nameHe' : 'nameEn'}
                  type="category"
                  width={140}
                  tick={{ fontSize: 10 }}
                />
                <Tooltip
                  formatter={(v: any) => [Number(v).toLocaleString(), lang === 'he' ? 'התרעות' : 'Alerts']}
                />
                <Bar dataKey="alertCount">
                  {operationStats.map((op, i) => (
                    <Cell key={i} fill={op.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Operations cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {operationStats.map(op => (
              <div
                key={op.id}
                className="bg-white rounded-lg shadow-sm p-3 border-s-4"
                style={{ borderColor: op.color }}
              >
                <h4 className="text-sm font-bold" style={{ color: op.color }}>
                  {lang === 'he' ? op.nameHe : op.nameEn}
                </h4>
                <p className="text-[10px] text-gray-400">{op.startDate} → {op.endDate} ({op.days} {lang === 'he' ? 'ימים' : 'days'})</p>
                <div className="grid grid-cols-3 gap-2 mt-2 text-center">
                  <div>
                    <div className="text-lg font-bold text-gray-900">{op.alertCount.toLocaleString()}</div>
                    <div className="text-[10px] text-gray-400">{lang === 'he' ? 'התרעות' : 'alerts'}</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-gray-900">{op.avgPerDay.toLocaleString()}</div>
                    <div className="text-[10px] text-gray-400">{lang === 'he' ? 'ממוצע/יום' : 'avg/day'}</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-gray-900">{op.cities.toLocaleString()}</div>
                    <div className="text-[10px] text-gray-400">{lang === 'he' ? 'ערים' : 'cities'}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Per Capita Section ── */}
      {activeSection === 'percapita' && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-gray-800">
            {lang === 'he' ? 'התרעות לנפש (לכל 1,000 תושבים)' : 'Alerts Per Capita (per 1,000 residents)'}
          </h3>
          {perCapitaRanking.length > 0 ? (
            <>
              <div className="bg-white rounded-lg shadow p-3">
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={perCapitaRanking} layout="vertical">
                    <XAxis type="number" tick={{ fontSize: 10 }} />
                    <YAxis
                      dataKey={lang === 'he' ? 'name' : 'nameEn'}
                      type="category"
                      width={100}
                      tick={{ fontSize: 10 }}
                    />
                    <Tooltip
                      formatter={(v: any) => [Number(v).toFixed(1), lang === 'he' ? 'לכל 1,000' : 'per 1,000']}
                    />
                    <Bar dataKey="per1000" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Table */}
              <div className="bg-white rounded-lg shadow overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-start">#</th>
                      <th className="px-3 py-2 text-start">{lang === 'he' ? 'עיר' : 'City'}</th>
                      <th className="px-3 py-2 text-end">{lang === 'he' ? 'אוכלוסייה' : 'Population'}</th>
                      <th className="px-3 py-2 text-end">{lang === 'he' ? 'התרעות' : 'Alerts'}</th>
                      <th className="px-3 py-2 text-end">{lang === 'he' ? 'ל-1,000' : 'Per 1K'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {perCapitaRanking.map((c, i) => (
                      <tr key={c.name} className="border-t border-gray-100 hover:bg-gray-50">
                        <td className="px-3 py-1.5 text-gray-400">{i + 1}</td>
                        <td className="px-3 py-1.5 font-medium">{lang === 'he' ? c.name : c.nameEn}</td>
                        <td className="px-3 py-1.5 text-end text-gray-500">{c.population.toLocaleString()}</td>
                        <td className="px-3 py-1.5 text-end">{c.alerts.toLocaleString()}</td>
                        <td className="px-3 py-1.5 text-end font-bold text-blue-600">{c.per1000.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="text-center text-gray-400 py-8">
              <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">{lang === 'he' ? 'טוען נתוני אוכלוסייה...' : 'Loading population data...'}</p>
            </div>
          )}
        </div>
      )}

      {/* ── Siren Ratio Section ── */}
      {activeSection === 'sirenratio' && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-gray-800">
            {lang === 'he' ? 'יחס ימי צפירה לשקט' : 'Siren Days vs Quiet Days'}
          </h3>
          <p className="text-xs text-gray-500">
            {lang === 'he'
              ? 'אחוז הימים שבהם נשמעה לפחות צפירה אחת בכל עיר'
              : 'Percentage of days with at least one siren per city'}
          </p>

          <div className="space-y-1.5">
            {topSirenRatio.map((city, i) => (
              <div key={city.name} className="bg-white rounded-lg shadow-sm p-2 flex items-center gap-2 sm:gap-3 flex-wrap sm:flex-nowrap">
                <span className="text-xs text-gray-400 w-5">{i + 1}</span>
                <span className="text-sm font-medium flex-1 min-w-0 truncate">
                  {lang === 'he' ? city.name : city.nameEn}
                </span>
                <div className="w-24 sm:w-32 h-2 bg-gray-100 rounded-full overflow-hidden flex-shrink-0">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-red-400 to-red-600"
                    style={{ width: `${Math.min(100, city.sirenRatio * 100)}%` }}
                  />
                </div>
                <span className="text-xs font-mono text-red-600 w-12 text-end">
                  {(city.sirenRatio * 100).toFixed(1)}%
                </span>
                <span className="text-[10px] text-gray-400 w-20 text-end">
                  {city.alertDays} / {city.alertDays + city.quietDays} {lang === 'he' ? 'ימים' : 'days'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, sub }: {
  icon: React.ReactNode; label: string; value: string; sub: string;
}) {
  return (
    <div className="bg-white rounded-lg shadow-sm p-3">
      <div className="flex items-center gap-2 mb-1">
        {icon}
        <span className="text-[10px] text-gray-500">{label}</span>
      </div>
      <div className="text-lg font-bold text-gray-900">{value}</div>
      <div className="text-[10px] text-gray-400">{sub}</div>
    </div>
  );
}
