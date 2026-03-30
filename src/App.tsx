import { useState, useEffect, useMemo, useCallback } from 'react';
import { Map, BarChart3, Table2, Siren, TrendingUp, GitCompare, Compass, Download, Share2, Link, Rocket } from 'lucide-react';
import type { Alert, CityStats, FilterState, Lang } from './types';
import { LangContext } from './i18n/LangContext';
import { t } from './i18n/translations';
import { loadWithCache, type LoadProgress } from './data/loader';
import { filterAlerts, computeCityStats, getUniqueZones } from './data/stats';
import { loadPopulationData, joinPopulation } from './data/population';
import { encodeFiltersToURL, decodeFiltersFromURL, exportCSV, exportGeoJSON } from './data/sharing';
import AlertMap from './components/AlertMap';
import FilterPanel from './components/FilterPanel';
import StatsPanel from './components/StatsPanel';
import CityTable from './components/CityTable';
import CityDetail from './components/CityDetail';
import LangToggle from './components/LangToggle';
import AdvancedStats from './components/AdvancedStats';
import CityComparison from './components/CityComparison';
import Timelapse from './components/Timelapse';
import DistanceCalculator from './components/WorldOverlay';
import IranStrikes from './components/IranStrikes';

type Tab = 'map' | 'statistics' | 'advanced' | 'comparison' | 'tools' | 'iran' | 'table';

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem('alert-map-lang');
    return (saved === 'en' || saved === 'he') ? saved : 'he';
  });
  const dir = lang === 'he' ? 'rtl' as const : 'ltr' as const;

  const [allAlerts, setAllAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromCache, setFromCache] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [progress, setProgress] = useState<LoadProgress>({ step: '', progress: 0 });
  const [activeTab, setActiveTab] = useState<Tab>('map');
  const [selectedCity, setSelectedCity] = useState<CityStats | null>(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [showTimelapse, setShowTimelapse] = useState(false);
  const [timelapseFilter, setTimelapseFilter] = useState<{ from: number; to: number } | null>(null);
  const [realtimeAlerts, setRealtimeAlerts] = useState<Alert[] | null>(null);
  const [populationData, setPopulationData] = useState<Map<string, { population: number; alertsPerCapita: number }> | undefined>();
  const [shareToast, setShareToast] = useState(false);

  const [filters, setFilters] = useState<FilterState>({
    dateFrom: null,
    dateTo: null,
    types: [],
    zones: [],
    searchQuery: '',
    preset: 'all',
  });

  // Persist lang preference
  useEffect(() => {
    localStorage.setItem('alert-map-lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  // Load data
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    loadWithCache(
      (p) => { if (!cancelled) setProgress(p); },
      ({ alerts }) => { if (!cancelled) setAllAlerts(alerts); }
    )
      .then(({ alerts, fromCache: cached }) => {
        if (!cancelled) {
          setAllAlerts(alerts);
          setFromCache(cached);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : String(err));
          setLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, []);

  // Decode URL params on mount
  useEffect(() => {
    const decoded = decodeFiltersFromURL();
    if (decoded) {
      if (decoded.filters) {
        setFilters(prev => ({ ...prev, ...decoded.filters }));
      }
      if (decoded.tab) setActiveTab(decoded.tab as Tab);
      if (decoded.lang === 'en' || decoded.lang === 'he') setLang(decoded.lang);
    }
  }, []);

  // Load population data in background
  useEffect(() => {
    if (allAlerts.length === 0) return;
    const cityAlertCounts = new globalThis.Map<string, number>();
    for (const a of allAlerts) {
      cityAlertCounts.set(a.cityName, (cityAlertCounts.get(a.cityName) || 0) + 1);
    }
    loadPopulationData().then(popData => {
      setPopulationData(joinPopulation(cityAlertCounts, popData));
    });
  }, [allAlerts]);

  // Alerts pre-filtered by user filters (before timelapse)
  const baseFilteredAlerts = useMemo(() =>
    filterAlerts(allAlerts, filters.dateFrom, filters.dateTo, filters.types, filters.zones, filters.searchQuery),
    [allAlerts, filters]
  );

  // Filtered alerts (with timelapse override)
  const filteredAlerts = useMemo(() => {
    if (showTimelapse && realtimeAlerts) {
      // Realtime mode — use only the active alerts provided by Timelapse
      return realtimeAlerts;
    }
    if (timelapseFilter && showTimelapse) {
      return baseFilteredAlerts.filter(a => a.timestamp >= timelapseFilter.from && a.timestamp <= timelapseFilter.to);
    }
    return baseFilteredAlerts;
  }, [baseFilteredAlerts, timelapseFilter, showTimelapse, realtimeAlerts]);

  // City stats based on filtered alerts
  const cityStats = useMemo(() => computeCityStats(filteredAlerts), [filteredAlerts]);

  // Available zones from ALL alerts (not filtered)
  const zones = useMemo(() => getUniqueZones(allAlerts), [allAlerts]);

  const handleSetLang = useCallback((l: Lang) => setLang(l), []);

  const handleTimelapseFilter = useCallback((from: number, to: number) => {
    setTimelapseFilter({ from, to });
  }, []);

  const handleActiveAlerts = useCallback((active: Alert[] | null) => {
    setRealtimeAlerts(active);
  }, []);

  const handleTimelapseReset = useCallback(() => {
    setShowTimelapse(false);
    setTimelapseFilter(null);
    setRealtimeAlerts(null);
  }, []);

  const handleShare = useCallback(() => {
    const url = encodeFiltersToURL(filters, activeTab, lang);
    navigator.clipboard.writeText(url).then(() => {
      setShareToast(true);
      setTimeout(() => setShareToast(false), 2000);
    });
  }, [filters, activeTab, lang]);

  const tabItems: { key: Tab; label: string; icon: React.ElementType }[] = [
    { key: 'map', label: t('map', lang), icon: Map },
    { key: 'statistics', label: t('statistics', lang), icon: BarChart3 },
    { key: 'advanced', label: lang === 'he' ? 'ניתוח מתקדם' : 'Advanced', icon: TrendingUp },
    { key: 'comparison', label: lang === 'he' ? 'השוואה' : 'Compare', icon: GitCompare },
    { key: 'tools', label: lang === 'he' ? 'כלים' : 'Tools', icon: Compass },
    { key: 'iran', label: t('iranStrikes', lang), icon: Rocket },
    { key: 'table', label: t('table', lang), icon: Table2 },
  ];

  // Loading screen
  if (loading) {
    const stepKey = progress.step as keyof typeof import('./i18n/translations') extends never ? 'loading' : typeof progress.step;
    return (
      <LangContext.Provider value={{ lang, setLang: handleSetLang, dir }}>
        <div className="h-screen flex flex-col items-center justify-center bg-gradient-to-br from-red-50 to-orange-50" dir={dir}>
          <Siren className="w-12 h-12 text-red-600 animate-pulse mb-4" />
          <h1 className="text-xl font-bold text-gray-800 mb-2">{t('appTitle', lang)}</h1>
          <p className="text-sm text-gray-500 mb-4">{stepKey ? t(stepKey as 'loading', lang) : t('loading', lang)}</p>
          <div className="w-64 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-red-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.max(5, progress.progress)}%` }}
            />
          </div>
          <div className="mt-6">
            <LangToggle />
          </div>
        </div>
      </LangContext.Provider>
    );
  }

  // Error screen
  if (loadError) {
    return (
      <LangContext.Provider value={{ lang, setLang: handleSetLang, dir }}>
        <div className="h-screen flex flex-col items-center justify-center bg-gradient-to-br from-red-50 to-orange-50" dir={dir}>
          <Siren className="w-12 h-12 text-red-400 mb-4" />
          <h1 className="text-xl font-bold text-gray-800 mb-2">{t('loadError', lang)}</h1>
          <p className="text-sm text-red-500 mb-4 max-w-md text-center">{loadError}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            {t('retry', lang)}
          </button>
          <div className="mt-4">
            <LangToggle />
          </div>
        </div>
      </LangContext.Provider>
    );
  }

  return (
    <LangContext.Provider value={{ lang, setLang: handleSetLang, dir }}>
      <div className="h-screen flex flex-col bg-gray-50" dir={dir}>
        {/* Header */}
        <header className="flex-shrink-0 bg-white border-b border-gray-200 shadow-sm z-20">
          <div className="flex items-center justify-between px-4 py-2">
            {/* Title */}
            <div className="flex items-center gap-2">
              <Siren className="w-6 h-6 text-red-600" />
              <div>
                <h1 className="text-base font-bold text-gray-900 leading-tight">{t('appTitle', lang)}</h1>
                <p className="text-[10px] text-gray-400 hidden sm:block">{t('appSubtitle', lang)}</p>
              </div>
            </div>

            {/* Lang toggle + actions */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400 hidden md:inline">
                {filteredAlerts.length.toLocaleString()} {t('alerts', lang)}
              </span>
              <button
                onClick={handleShare}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 relative"
                title={lang === 'he' ? 'שתף קישור' : 'Share link'}
              >
                <Share2 className="w-4 h-4" />
                {shareToast && (
                  <span className="absolute -top-8 start-1/2 -translate-x-1/2 bg-gray-800 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap">
                    {lang === 'he' ? 'הקישור הועתק' : 'Link copied'}
                  </span>
                )}
              </button>
              <div className="relative group">
                <button className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600">
                  <Download className="w-4 h-4" />
                </button>
                <div className="absolute end-0 top-full mt-1 bg-white border rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-30 min-w-[120px]">
                  <button
                    onClick={() => exportCSV(filteredAlerts)}
                    className="w-full px-3 py-1.5 text-xs text-start hover:bg-gray-50"
                  >
                    📊 CSV
                  </button>
                  <button
                    onClick={() => exportGeoJSON(filteredAlerts)}
                    className="w-full px-3 py-1.5 text-xs text-start hover:bg-gray-50"
                  >
                    🗺️ GeoJSON
                  </button>
                </div>
              </div>
              <LangToggle />
            </div>
          </div>

          {/* Tabs — second row, scrollable */}
          <nav className="flex gap-1 bg-gray-100 px-2 py-0.5 overflow-x-auto scrollbar-hide">
            {tabItems.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap flex-shrink-0 ${
                  activeTab === key
                    ? 'bg-white text-red-600 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </nav>
        </header>

        {/* Main content */}
        <main className="flex-1 flex overflow-hidden">
          {/* Sidebar filters */}
          <aside className="flex-shrink-0 w-64 border-e border-gray-200 bg-white overflow-hidden hidden lg:block">
            <FilterPanel filters={filters} onChange={setFilters} zones={zones} />
          </aside>

          {/* Content area */}
          <div className="flex-1 overflow-hidden relative">
            {activeTab === 'map' && (
              <>
                <AlertMap
                  alerts={filteredAlerts}
                  cityStats={cityStats}
                  onCityClick={setSelectedCity}
                />
                {/* Timelapse overlay at bottom of map */}
                <div className="absolute bottom-4 start-4 end-4 z-10">
                  {showTimelapse ? (
                    <Timelapse
                      alerts={baseFilteredAlerts}
                      onTimeFilter={handleTimelapseFilter}
                      onActiveAlerts={handleActiveAlerts}
                      onReset={handleTimelapseReset}
                    />
                  ) : (
                    <button
                      onClick={() => setShowTimelapse(true)}
                      className="bg-white/90 backdrop-blur-sm rounded-lg shadow px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-white"
                    >
                      ▶ {lang === 'he' ? 'הפעל טיימלאפס' : 'Play Timelapse'}
                    </button>
                  )}
                </div>
              </>
            )}
            {activeTab === 'statistics' && (
              <div className="h-full overflow-y-auto p-4">
                <StatsPanel alerts={filteredAlerts} cityStats={cityStats} />
              </div>
            )}
            {activeTab === 'advanced' && (
              <div className="h-full overflow-y-auto p-4">
                <AdvancedStats
                  alerts={filteredAlerts}
                  cityStats={cityStats}
                  populationData={populationData}
                />
              </div>
            )}
            {activeTab === 'comparison' && (
              <div className="h-full overflow-y-auto p-4">
                <CityComparison alerts={filteredAlerts} cityStats={cityStats} />
              </div>
            )}
            {activeTab === 'tools' && (
              <div className="h-full overflow-y-auto p-4 space-y-4">
                <DistanceCalculator alerts={filteredAlerts} />
              </div>
            )}
            {activeTab === 'iran' && (
              <div className="h-full overflow-y-auto p-4">
                <IranStrikes alerts={filteredAlerts} filters={filters} />
              </div>
            )}
            {activeTab === 'table' && (
              <div className="h-full overflow-y-auto p-4">
                <CityTable cityStats={cityStats} alerts={filteredAlerts} onCityClick={setSelectedCity} />
              </div>
            )}
          </div>
        </main>

        {/* Footer */}
        <footer className="flex-shrink-0 bg-white border-t border-gray-200 px-4 py-1.5 text-[10px] text-gray-400 flex flex-col sm:flex-row justify-between gap-0.5">
          <span>{t('dataSource', lang)}{fromCache ? ` · ${t('cachedLoad', lang)}` : ''}</span>
          <span className="hidden sm:inline">{t('disclaimer', lang)}</span>
        </footer>

        {/* City detail panel */}
        {selectedCity && (
          <CityDetail
            city={selectedCity}
            alerts={filteredAlerts}
            onClose={() => setSelectedCity(null)}
          />
        )}

        {/* Mobile filter button */}
        <button
          onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
          className={`lg:hidden fixed ${showTimelapse ? 'bottom-36' : 'bottom-20'} end-4 z-30 w-12 h-12 rounded-full bg-red-600 text-white shadow-lg flex items-center justify-center hover:bg-red-700 transition-all`}
        >
          <BarChart3 className="w-5 h-5" />
        </button>

        {/* Mobile filter drawer */}
        {mobileFilterOpen && (
          <div className="lg:hidden fixed inset-0 z-40">
            <div className="absolute inset-0 bg-black/30" onClick={() => setMobileFilterOpen(false)} />
            <div className="absolute bottom-0 start-0 end-0 max-h-[80vh] bg-white rounded-t-2xl overflow-y-auto shadow-2xl pb-6">
              <div className="w-12 h-1 bg-gray-300 rounded-full mx-auto mt-2 mb-1" />
              <FilterPanel filters={filters} onChange={setFilters} zones={zones} />
            </div>
          </div>
        )}
      </div>
    </LangContext.Provider>
  );
}
