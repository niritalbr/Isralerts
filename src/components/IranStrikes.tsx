import { useMemo, useState, useEffect } from 'react';
import {
  Rocket, Globe, Target, Shield, Crosshair,
  ChevronDown, ChevronUp, ExternalLink, MapPin
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, CartesianGrid, Legend
} from 'recharts';
import { Map as MapLibreMap } from 'react-map-gl/maplibre';
import { DeckGL } from '@deck.gl/react';
import { ArcLayer, ScatterplotLayer } from '@deck.gl/layers';
import type { MapViewState } from '@deck.gl/core';
import type { Alert, IranianStrike, PairedStrike, FilterState } from '../types';
import {
  IRANIAN_STRIKES, IRAN_CENTER, TARGET_COUNTRIES,
  getStrikesByCountry, pairStrikesWithAlerts,
  getTotalProjectiles, getWeaponBreakdown,
} from '../data/iranianStrikes';
import { fetchGdeltTimeline, type GdeltTimelinePoint } from '../data/gdeltNews';
import { useLang } from '../i18n/LangContext';
import 'maplibre-gl/dist/maplibre-gl.css';

interface IranStrikesProps {
  alerts: Alert[];
  filters: FilterState;
}

const WEAPON_COLORS: Record<string, string> = {
  ballistic_missile: '#ef4444',
  cruise_missile: '#f59e0b',
  drone: '#8b5cf6',
  artillery: '#6b7280',
};

const WEAPON_LABELS: Record<string, { he: string; en: string }> = {
  ballistic_missile: { he: 'טיל בליסטי', en: 'Ballistic Missile' },
  cruise_missile: { he: 'טיל שיוט', en: 'Cruise Missile' },
  drone: { he: 'כלי טיס', en: 'Drone/UAV' },
  artillery: { he: 'ארטילריה', en: 'Artillery' },
};

const COUNTRY_COLORS: Record<string, string> = {
  Israel: '#ef4444',
  Iraq: '#f59e0b',
  Syria: '#22c55e',
  Pakistan: '#3b82f6',
  Qatar: '#ec4899',
};

const WORLD_VIEW: MapViewState = {
  longitude: 48, latitude: 32, zoom: 3.5, pitch: 0, bearing: 0,
};

type Section = 'overview' | 'operations' | 'pairing' | 'countries' | 'weapons';

const HE_MONTHS = ['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];
const EN_MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function formatDate(dateStr: string, lang: 'he' | 'en'): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (lang === 'he') return `${d} ב${HE_MONTHS[m - 1]} ${y}`;
  return `${EN_MONTHS[m - 1]} ${d}, ${y}`;
}

function formatDateRange(date: string, endDate: string | null, lang: 'he' | 'en'): string {
  if (!endDate) return formatDate(date, lang);
  return `${formatDate(date, lang)} – ${formatDate(endDate, lang)}`;
}

export default function IranStrikes({ alerts, filters }: IranStrikesProps) {
  const { lang } = useLang();
  const [activeSection, setActiveSection] = useState<Section>('overview');
  const [expandedOp, setExpandedOp] = useState<string | null>(null);
  const [gdeltData, setGdeltData] = useState<GdeltTimelinePoint[]>([]);
  const [viewState, setViewState] = useState<MapViewState>(WORLD_VIEW);

  const strikes = useMemo(() => {
    let s = IRANIAN_STRIKES;
    if (filters.dateFrom) s = s.filter(op => (op.endDate || op.date) >= filters.dateFrom!);
    if (filters.dateTo) s = s.filter(op => op.date <= filters.dateTo!);
    return s;
  }, [filters.dateFrom, filters.dateTo]);
  const byCountry = useMemo(() => getStrikesByCountry(strikes), [strikes]);
  const paired = useMemo(() => pairStrikesWithAlerts(strikes, alerts), [strikes, alerts]);
  const totalProjectiles = useMemo(() => getTotalProjectiles(strikes), [strikes]);
  const weaponBreakdown = useMemo(() => getWeaponBreakdown(strikes), [strikes]);

  // Fetch GDELT timeline
  useEffect(() => {
    fetchGdeltTimeline('2017-01-01', '2025-12-31').then(setGdeltData);
  }, []);

  // Total casualties
  const totalKilled = strikes.reduce((s, st) => s + (st.killed || 0), 0);
  const totalInjured = strikes.reduce((s, st) => s + (st.injured || 0), 0);

  // Countries stats
  const countryStats = useMemo(() =>
    Object.entries(byCountry).map(([country, ops]) => ({
      country,
      countryHe: ops[0].targetCountriesHe[ops[0].targetCountries.indexOf(country)] || country,
      operations: ops.length,
      projectiles: ops.reduce((s, o) => s + o.totalProjectiles, 0),
      color: COUNTRY_COLORS[country] || '#6b7280',
    })).sort((a, b) => b.projectiles - a.projectiles)
  , [byCountry]);

  // Weapon stacked data per operation
  const weaponStackData = useMemo(() =>
    strikes.map(s => {
      const row: Record<string, string | number> = {
        name: s.operationName || s.id.replace(/_/g, ' '),
      };
      for (const w of s.weapons) {
        row[w.type] = (row[w.type] as number || 0) + w.count;
      }
      return row;
    })
  , [strikes]);

  // Arc data for world map
  const arcData = useMemo(() =>
    strikes.flatMap(s =>
      s.targets.map(target => ({
        source: IRAN_CENTER,
        target: { lat: target.lat, lng: target.lng },
        country: s.targetCountries[0],
        name: target.name,
        projectiles: s.totalProjectiles,
        color: COUNTRY_COLORS[s.targetCountries[0]] || '#6b7280',
      }))
    )
  , [strikes]);

  // Target scatter data
  const targetScatter = useMemo(() =>
    strikes.flatMap(s =>
      s.targets.map(t => ({
        lat: t.lat,
        lng: t.lng,
        name: t.name,
        country: s.targetCountries[0],
        color: COUNTRY_COLORS[s.targetCountries[0]] || '#6b7280',
      }))
    )
  , [strikes]);

  // Timeline data combining operations with GDELT
  const timelineData = useMemo(() => {
    const dateMap = new globalThis.Map<string, { date: string; projectiles: number; gdelt: number }>();

    for (const s of strikes) {
      const d = s.date;
      if (!dateMap.has(d)) dateMap.set(d, { date: d, projectiles: 0, gdelt: 0 });
      dateMap.get(d)!.projectiles += s.totalProjectiles;
    }

    for (const g of gdeltData) {
      const d = g.date.slice(0, 10);
      if (!dateMap.has(d)) dateMap.set(d, { date: d, projectiles: 0, gdelt: 0 });
      dateMap.get(d)!.gdelt = g.value;
    }

    return [...dateMap.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [strikes, gdeltData]);

  // deck.gl layers for world map
  const arcLayer = useMemo(() => new ArcLayer({
    id: 'strike-arcs',
    data: arcData,
    getSourcePosition: (d: typeof arcData[number]) => [d.source.lng, d.source.lat],
    getTargetPosition: (d: typeof arcData[number]) => [d.target.lng, d.target.lat],
    getSourceColor: [220, 38, 38, 200],
    getTargetColor: (d: typeof arcData[number]) => {
      const hex = d.color;
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return [r, g, b, 200] as [number, number, number, number];
    },
    getWidth: (d: typeof arcData[number]) => Math.max(1, Math.log2(d.projectiles + 1)),
    widthMinPixels: 1,
    widthMaxPixels: 6,
    greatCircle: true,
  }), [arcData]);

  const iranDot = useMemo(() => new ScatterplotLayer({
    id: 'iran-dot',
    data: [IRAN_CENTER],
    getPosition: (d: typeof IRAN_CENTER) => [d.lng, d.lat],
    getFillColor: [220, 38, 38, 255],
    getRadius: 50000,
    radiusMinPixels: 6,
    radiusMaxPixels: 12,
  }), []);

  const targetDots = useMemo(() => new ScatterplotLayer({
    id: 'target-dots',
    data: targetScatter,
    getPosition: (d: typeof targetScatter[number]) => [d.lng, d.lat],
    getFillColor: (d: typeof targetScatter[number]) => {
      const hex = d.color;
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return [r, g, b, 255] as [number, number, number, number];
    },
    getRadius: 30000,
    radiusMinPixels: 4,
    radiusMaxPixels: 8,
  }), [targetScatter]);

  const sections: { key: Section; icon: React.ElementType; label: string }[] = [
    { key: 'overview', icon: Globe, label: lang === 'he' ? 'סקירה' : 'Overview' },
    { key: 'operations', icon: Target, label: lang === 'he' ? 'מבצעים' : 'Operations' },
    { key: 'pairing', icon: Rocket, label: lang === 'he' ? 'התרעות' : 'Alert Pairing' },
    { key: 'countries', icon: MapPin, label: lang === 'he' ? 'מדינות' : 'By Country' },
    { key: 'weapons', icon: Crosshair, label: lang === 'he' ? 'חימוש' : 'Weapons' },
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
      {strikes.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center text-gray-400">
          {lang === 'he'
            ? 'אין מבצעים איראניים בטווח התאריכים הנבחר'
            : 'No Iranian operations match the selected date range'}
        </div>
      ) : (<>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <QuickStat
          icon={<Rocket className="w-4 h-4 text-red-600" />}
          label={lang === 'he' ? 'מבצעים' : 'Operations'}
          value={strikes.length.toString()}
          sub={strikes.length > 0
            ? `${formatDate(strikes[0].date, lang)} – ${formatDate(strikes[strikes.length - 1].date, lang)}`
            : '–'}
        />
        <QuickStat
          icon={<Target className="w-4 h-4 text-orange-600" />}
          label={lang === 'he' ? 'סה"כ קליעים' : 'Total Projectiles'}
          value={totalProjectiles.toLocaleString()}
          sub={lang === 'he' ? `${weaponBreakdown.length} סוגים` : `${weaponBreakdown.length} types`}
        />
        <QuickStat
          icon={<Globe className="w-4 h-4 text-blue-600" />}
          label={lang === 'he' ? 'מדינות מטרה' : 'Target Countries'}
          value={Object.keys(byCountry).length.toString()}
          sub={Object.keys(byCountry).join(', ')}
        />
        <QuickStat
          icon={<Shield className="w-4 h-4 text-green-600" />}
          label={lang === 'he' ? 'נפגעים' : 'Casualties'}
          value={`${totalKilled} / ${totalInjured}`}
          sub={lang === 'he' ? 'הרוגים / פצועים' : 'killed / injured'}
        />
      </div>

      {/* ── Overview Section ── */}
      {activeSection === 'overview' && (
        <div className="space-y-4">
          <p className="text-xs text-gray-500">
            {lang === 'he'
              ? 'סקירה גיאוגרפית וציר זמן של כלל המתקפות האיראניות — מקור השיגור, מדינות יעד וכיסוי תקשורתי.'
              : 'Geographic overview and timeline of all Iranian strike operations — launch origin, target countries, and media coverage.'}
          </p>
          {/* World map */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden" style={{ height: 400 }}>
            <DeckGL
              viewState={viewState}
              onViewStateChange={({ viewState: vs }) => setViewState(vs as MapViewState)}
              controller={true}
              layers={[arcLayer, iranDot, targetDots]}
            >
              <MapLibreMap
                mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
                attributionControl={false}
              />
            </DeckGL>
          </div>

          {/* Map legend */}
          <div className="flex flex-wrap gap-3 text-xs">
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-red-600 inline-block" />
              {lang === 'he' ? 'איראן (מקור)' : 'Iran (source)'}
            </span>
            {countryStats.map(c => (
              <span key={c.country} className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: c.color }} />
                {lang === 'he' ? c.countryHe : c.country}
              </span>
            ))}
          </div>

          {/* Timeline with GDELT overlay */}
          {timelineData.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">
                {lang === 'he' ? 'ציר זמן: מבצעים + כיסוי תקשורתי (GDELT)' : 'Timeline: Operations + News Volume (GDELT)'}
              </h3>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={timelineData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 9 }} tickFormatter={(d: string) => formatDate(d, lang)} />
                  <YAxis yAxisId="left" tick={{ fontSize: 9 }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 9 }} />
                  <Tooltip />
                  <Area yAxisId="right" type="monotone" dataKey="gdelt" stroke="#94a3b8" fill="#f1f5f9" fillOpacity={0.5} name={lang === 'he' ? 'כיסוי תקשורתי' : 'News Volume'} />
                  <Bar yAxisId="left" dataKey="projectiles" fill="#ef4444" name={lang === 'he' ? 'קליעים' : 'Projectiles'} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* ── Operations Section ── */}
      {activeSection === 'operations' && (
        <div className="space-y-3">
          <p className="text-xs text-gray-500">
            {lang === 'he'
              ? `${strikes.length} מבצעי תקיפה איראניים. לחצו על מבצע לפרטים נוספים — חימוש, מטרות, הקשר והשלכות.`
              : `${strikes.length} Iranian strike operations. Click an operation for details — weapons, targets, context and aftermath.`}
          </p>
          {strikes.map(s => (
            <OperationCard
              key={s.id}
              strike={s}
              expanded={expandedOp === s.id}
              onToggle={() => setExpandedOp(expandedOp === s.id ? null : s.id)}
              lang={lang}
            />
          ))}
        </div>
      )}

      {/* ── Alert Pairing Section ── */}
      {activeSection === 'pairing' && (
        <div className="space-y-4">
          <p className="text-xs text-gray-500">
            {lang === 'he'
              ? 'התאמה בין מתקפות איראניות על ישראל לנתוני התרעות אדום של פיקוד העורף.'
              : 'Matching Iranian attacks on Israel with Red Alert data from Pikud HaOref.'}
          </p>
          {paired.length === 0 ? (
            <div className="text-center text-gray-400 py-8">
              {lang === 'he' ? 'אין נתוני התרעות תואמים' : 'No matching alert data found'}
            </div>
          ) : (
            paired.map(p => (
              <PairingCard key={p.id} paired={p} lang={lang} />
            ))
          )}
        </div>
      )}

      {/* ── By Country Section ── */}
      {activeSection === 'countries' && (
        <div className="space-y-4">
          {/* Horizontal bar chart */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">
              {lang === 'he' ? 'קליעים לפי מדינת יעד' : 'Projectiles by Target Country'}
            </h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={countryStats} layout="vertical">
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis dataKey={lang === 'he' ? 'countryHe' : 'country'} type="category" width={80} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: any) => [Number(v).toLocaleString(), lang === 'he' ? 'קליעים' : 'Projectiles']} />
                <Bar dataKey="projectiles">
                  {countryStats.map((c, i) => (
                    <Cell key={i} fill={c.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Country cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {countryStats.map(c => {
              const ops = byCountry[c.country];
              return (
                <div key={c.country} className="bg-white rounded-xl shadow-sm border-s-4 p-4" style={{ borderColor: c.color }}>
                  <h4 className="text-sm font-bold" style={{ color: c.color }}>
                    {lang === 'he' ? c.countryHe : c.country}
                  </h4>
                  <div className="grid grid-cols-2 gap-2 mt-2 text-center text-xs">
                    <div>
                      <div className="text-lg font-bold text-gray-900">{c.operations}</div>
                      <div className="text-gray-400">{lang === 'he' ? 'מבצעים' : 'operations'}</div>
                    </div>
                    <div>
                      <div className="text-lg font-bold text-gray-900">{c.projectiles.toLocaleString()}</div>
                      <div className="text-gray-400">{lang === 'he' ? 'קליעים' : 'projectiles'}</div>
                    </div>
                  </div>
                  <div className="mt-2 text-[10px] text-gray-500">
                    {ops.map(o => o.operationName || formatDate(o.date, lang)).join(' · ')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Weapons Section ── */}
      {activeSection === 'weapons' && (
        <div className="space-y-4">
          {/* Stacked bar by operation */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">
              {lang === 'he' ? 'חימוש לפי מבצע' : 'Weapons by Operation'}
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={weaponStackData} layout="vertical">
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 9 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {Object.entries(WEAPON_COLORS).map(([type, color]) => (
                  <Bar
                    key={type}
                    dataKey={type}
                    stackId="a"
                    fill={color}
                    name={WEAPON_LABELS[type]?.[lang] || type}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Weapon type pie */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">
                {lang === 'he' ? 'התפלגות סוגי חימוש' : 'Weapon Type Distribution'}
              </h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={weaponBreakdown.map(w => ({
                      ...w,
                      label: WEAPON_LABELS[w.type]?.[lang] || w.type,
                      color: WEAPON_COLORS[w.type] || '#6b7280',
                    }))}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={85}
                    dataKey="totalCount"
                    nameKey="label"
                    label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {weaponBreakdown.map((w, i) => (
                      <Cell key={i} fill={WEAPON_COLORS[w.type] || '#6b7280'} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Missile catalog */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">
                {lang === 'he' ? 'קטלוג טילים' : 'Missile Catalog'}
              </h3>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {weaponBreakdown.map(w => (
                  <div key={w.name} className="flex items-center justify-between text-xs p-2 bg-gray-50 rounded">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full inline-block"
                        style={{ backgroundColor: WEAPON_COLORS[w.type] || '#6b7280' }}
                      />
                      <span className="font-medium text-gray-800">{w.name}</span>
                    </div>
                    <div className="text-gray-500">
                      {w.totalCount.toLocaleString()} {lang === 'he' ? 'יח\'' : 'units'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      </>)}
    </div>
  );
}

function QuickStat({ icon, label, value, sub }: {
  icon: React.ReactNode; label: string; value: string; sub: string;
}) {
  return (
    <div className="bg-white rounded-lg shadow-sm p-3">
      <div className="flex items-center gap-2 mb-1">
        {icon}
        <span className="text-[10px] text-gray-500">{label}</span>
      </div>
      <div className="text-lg font-bold text-gray-900">{value}</div>
      <div className="text-[10px] text-gray-400 truncate">{sub}</div>
    </div>
  );
}

function OperationCard({ strike, expanded, onToggle, lang }: {
  strike: IranianStrike; expanded: boolean; onToggle: () => void; lang: 'he' | 'en';
}) {
  const name = lang === 'he'
    ? (strike.operationNameHe || strike.operationName || strike.id)
    : (strike.operationName || strike.id);

  const countries = lang === 'he'
    ? strike.targetCountriesHe.join(', ')
    : strike.targetCountries.join(', ');

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0">
            <Rocket className="w-5 h-5 text-red-600" />
          </div>
          <div className="min-w-0 text-start">
            <h4 className="text-sm font-bold text-gray-900 truncate">{name}</h4>
            <p className="text-[10px] text-gray-500">{formatDateRange(strike.date, strike.endDate, lang)} · {countries}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <span className="text-sm font-bold text-red-600">{strike.totalProjectiles}</span>
          {expanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-gray-100 p-4 space-y-3">
          {/* Context */}
          <p className="text-xs text-gray-600">{lang === 'he' ? strike.contextHe : strike.context}</p>

          {/* Weapons grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {strike.weapons.map((w, i) => (
              <div key={i} className="bg-gray-50 rounded-lg p-2 text-xs">
                <div className="flex items-center gap-1 mb-0.5">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: WEAPON_COLORS[w.type] || '#6b7280' }} />
                  <span className="font-medium text-gray-800">{w.name}</span>
                </div>
                <div className="text-gray-500">
                  ×{w.count} {w.rangeKm ? `· ${w.rangeKm}km` : ''}
                </div>
              </div>
            ))}
          </div>

          {/* Targets */}
          <div>
            <h5 className="text-xs font-semibold text-gray-700 mb-1">{lang === 'he' ? 'מטרות' : 'Targets'}</h5>
            <div className="flex flex-wrap gap-1">
              {strike.targets.map((t, i) => (
                <span key={i} className="text-[10px] bg-red-50 text-red-700 rounded px-2 py-0.5">
                  {lang === 'he' ? t.nameHe : t.name}
                </span>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div className="flex flex-wrap gap-3 text-xs text-gray-500">
            {strike.interceptionRate !== null && (
              <span>🛡️ {lang === 'he' ? 'יירוט:' : 'Interception:'} {(strike.interceptionRate * 100).toFixed(0)}%</span>
            )}
            {strike.killed !== null && (
              <span>💀 {lang === 'he' ? 'הרוגים:' : 'Killed:'} {strike.killed}</span>
            )}
            {strike.injured !== null && (
              <span>🩹 {lang === 'he' ? 'פצועים:' : 'Injured:'} {strike.injured}</span>
            )}
            {strike.executedBy.length > 0 && (
              <span>🏴 {strike.executedBy.join(', ')}</span>
            )}
          </div>

          {/* Wiki link */}
          <a
            href={strike.wikiUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
          >
            <ExternalLink className="w-3 h-3" />
            Wikipedia
          </a>
        </div>
      )}
    </div>
  );
}

function PairingCard({ paired, lang }: { paired: PairedStrike; lang: 'he' | 'en' }) {
  const name = lang === 'he'
    ? (paired.operationNameHe || paired.operationName || paired.id)
    : (paired.operationName || paired.id);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 space-y-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h4 className="text-sm font-bold text-red-700">{name}</h4>
        <span className="text-xs text-gray-500">{formatDateRange(paired.date, paired.endDate, lang)}</span>
      </div>

      {/* Metrics grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
        <MetricBox
          label={lang === 'he' ? 'קליעים ששוגרו' : 'Projectiles Launched'}
          value={paired.totalProjectiles.toLocaleString()}
          color="text-red-600"
        />
        <MetricBox
          label={lang === 'he' ? 'התרעות שנקלטו' : 'Red Alerts Triggered'}
          value={paired.alertCount.toLocaleString()}
          color="text-orange-600"
        />
        <MetricBox
          label={lang === 'he' ? 'ערים שהותרעו' : 'Cities Alerted'}
          value={paired.citiesHit.length.toLocaleString()}
          color="text-blue-600"
        />
        <MetricBox
          label={lang === 'he' ? 'משך (דקות)' : 'Duration (min)'}
          value={paired.durationMinutes?.toLocaleString() || '–'}
          color="text-purple-600"
        />
      </div>

      {/* Comparison with normal */}
      <div className="bg-gray-50 rounded-lg p-3 text-xs">
        <div className="flex justify-between mb-1">
          <span className="text-gray-600">
            {lang === 'he' ? 'ממוצע יומי (30 יום לפני)' : 'Avg daily alerts (30d before)'}
          </span>
          <span className="font-medium text-gray-800">{paired.avgDailyAlerts30d.toFixed(1)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">
            {lang === 'he' ? 'התרעות ביום המתקפה' : 'Alerts on attack day'}
          </span>
          <span className="font-bold text-red-600">{paired.alertCount.toLocaleString()}</span>
        </div>
        {paired.avgDailyAlerts30d > 0 && (
          <div className="mt-1 text-right">
            <span className="text-red-600 font-bold">
              ×{(paired.alertCount / paired.avgDailyAlerts30d).toFixed(0)}
            </span>
            <span className="text-gray-400 ms-1">
              {lang === 'he' ? 'מעל הממוצע' : 'above average'}
            </span>
          </div>
        )}
      </div>

      {/* Zones */}
      {paired.zonesHit.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {paired.zonesHit.slice(0, 10).map(z => (
            <span key={z} className="text-[10px] bg-gray-100 rounded px-1.5 py-0.5">{z}</span>
          ))}
          {paired.zonesHit.length > 10 && (
            <span className="text-[10px] text-gray-400">+{paired.zonesHit.length - 10}</span>
          )}
        </div>
      )}

      {/* Interception */}
      {paired.interceptionRate !== null && (
        <div className="flex items-center gap-2">
          <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-green-400 to-green-600"
              style={{ width: `${paired.interceptionRate * 100}%` }}
            />
          </div>
          <span className="text-xs font-medium text-green-700">
            {(paired.interceptionRate * 100).toFixed(0)}% {lang === 'he' ? 'יירוט' : 'intercepted'}
          </span>
        </div>
      )}
    </div>
  );
}

function MetricBox({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="bg-gray-50 rounded-lg p-2">
      <div className={`text-xl font-bold ${color}`}>{value}</div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  );
}
