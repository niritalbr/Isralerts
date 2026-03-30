import { useState, useCallback, useMemo } from 'react';
import { Map as MapLibreMap } from 'react-map-gl/maplibre';
import { DeckGL } from '@deck.gl/react';
import { ScatterplotLayer } from '@deck.gl/layers';
import { HeatmapLayer } from '@deck.gl/aggregation-layers';
import type { MapViewState, PickingInfo } from '@deck.gl/core';
import type { Alert, CityStats } from '../types';
import { useLang } from '../i18n/LangContext';
import { t } from '../i18n/translations';
import 'maplibre-gl/dist/maplibre-gl.css';

const ISRAEL_CENTER: MapViewState = {
  longitude: 34.8,
  latitude: 31.5,
  zoom: 7.5,
  pitch: 0,
  bearing: 0,
};

const TYPE_COLORS: Record<string, [number, number, number]> = {
  rocket: [239, 68, 68],
  drone: [168, 85, 247],
  warning: [249, 115, 22],
};

interface AlertMapProps {
  alerts: Alert[];
  cityStats: CityStats[];
  onCityClick?: (city: CityStats) => void;
}

export default function AlertMap({ alerts, cityStats, onCityClick }: AlertMapProps) {
  const { lang } = useLang();
  const [viewState, setViewState] = useState<MapViewState>(ISRAEL_CENTER);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [satellite, setSatellite] = useState(false);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string } | null>(null);

  const scatterLayer = useMemo(() => new ScatterplotLayer<Alert>({
    id: 'alerts-scatter',
    data: alerts,
    getPosition: (d: Alert) => [d.lng, d.lat],
    getFillColor: (d: Alert) => [...TYPE_COLORS[d.type], 180] as [number, number, number, number],
    getRadius: 800,
    radiusMinPixels: 3,
    radiusMaxPixels: 15,
    pickable: true,
    visible: !showHeatmap,
    updateTriggers: {
      getPosition: [alerts.length],
      visible: [showHeatmap],
    },
  }), [alerts, showHeatmap]);

  const heatmapLayer = useMemo(() => new HeatmapLayer<Alert>({
    id: 'alerts-heatmap',
    data: alerts,
    getPosition: (d: Alert) => [d.lng, d.lat],
    getWeight: () => 1,
    radiusPixels: 30,
    intensity: 1,
    threshold: 0.05,
    visible: showHeatmap,
    updateTriggers: {
      getPosition: [alerts.length],
      visible: [showHeatmap],
    },
  }), [alerts, showHeatmap]);

  const handleHover = useCallback((info: PickingInfo) => {
    if (info.object) {
      const a = info.object as Alert;
      const name = lang === 'he' ? a.cityName : a.cityNameEn;
      const typeLabel = lang === 'he'
        ? (a.type === 'rocket' ? 'רקטות' : a.type === 'drone' ? 'כלי טיס' : 'התרעה')
        : (a.type === 'rocket' ? 'Rocket' : a.type === 'drone' ? 'Drone' : 'Warning');
      setTooltip({
        x: info.x,
        y: info.y,
        text: `${name} | ${typeLabel} | ${a.date} ${a.time}`,
      });
    } else {
      setTooltip(null);
    }
  }, [lang]);

  const handleClick = useCallback((info: PickingInfo) => {
    if (info.object && onCityClick) {
      const a = info.object as Alert;
      const city = cityStats.find(c => c.name === a.cityName);
      if (city) onCityClick(city);
    }
  }, [cityStats, onCityClick]);

  const flyToCity = useCallback((lat: number, lng: number) => {
    setViewState(prev => ({
      ...prev,
      latitude: lat,
      longitude: lng,
      zoom: 12,
      transitionDuration: 1000,
    }));
  }, []);

  return (
    <div className="relative w-full h-full">
      <DeckGL
        viewState={viewState}
        onViewStateChange={({ viewState: vs }) => setViewState(vs as MapViewState)}
        controller={true}
        layers={[heatmapLayer, scatterLayer]}
        onHover={handleHover}
        onClick={handleClick}
        getCursor={({ isHovering }) => isHovering ? 'pointer' : 'grab'}
      >
        <MapLibreMap
          mapStyle={satellite
            ? 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'
            : 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json'}
          attributionControl={false}
        />
      </DeckGL>

      {/* Map controls */}
      <div className="absolute top-3 left-3 flex gap-1.5 sm:gap-2 z-10" dir="ltr">
        <button
          onClick={() => setShowHeatmap(false)}
          className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
            !showHeatmap
              ? 'bg-red-600 text-white shadow-lg'
              : 'bg-white/90 text-gray-700 hover:bg-white shadow'
          }`}
        >
          {t('points', lang)}
        </button>
        <button
          onClick={() => setShowHeatmap(true)}
          className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
            showHeatmap
              ? 'bg-red-600 text-white shadow-lg'
              : 'bg-white/90 text-gray-700 hover:bg-white shadow'
          }`}
        >
          {t('heatmap', lang)}
        </button>
        <button
          onClick={() => setSatellite(!satellite)}
          className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
            satellite
              ? 'bg-gray-800 text-white shadow-lg'
              : 'bg-white/90 text-gray-700 hover:bg-white shadow'
          }`}
        >
          {t('satellite', lang)}
        </button>
      </div>

      {/* Legend */}
      <div className="absolute bottom-20 left-3 bg-white/90 backdrop-blur-sm rounded-lg shadow px-2 sm:px-3 py-1.5 sm:py-2 z-10 text-[10px] sm:text-xs" dir="ltr">
        <div className="flex gap-3">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />
            {t('rockets', lang)}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500 inline-block" />
            {t('drones', lang)}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block" />
            {t('warnings', lang)}
          </span>
        </div>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="absolute z-20 bg-gray-900 text-white text-xs px-2.5 py-1.5 rounded-lg shadow-lg pointer-events-none whitespace-nowrap"
          style={{ left: tooltip.x + 10, top: tooltip.y - 30 }}
        >
          {tooltip.text}
        </div>
      )}

      {/* Alert count badge */}
      <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm rounded-lg shadow px-3 py-2 z-10 text-sm font-medium">
        {alerts.length.toLocaleString()} {t('alerts', lang)}
      </div>

      {/* Expose flyToCity for parent */}
      <FlyHelper flyToCity={flyToCity} />
    </div>
  );
}

// Expose flyToCity via ref-like pattern
let _flyToCity: ((lat: number, lng: number) => void) | null = null;

export function flyToCity(lat: number, lng: number) {
  _flyToCity?.(lat, lng);
}

function FlyHelper({ flyToCity }: { flyToCity: (lat: number, lng: number) => void }) {
  _flyToCity = flyToCity;
  return null;
}
