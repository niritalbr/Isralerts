import { useState, useMemo } from 'react';
import { MapPin, Ruler, X } from 'lucide-react';
import type { Alert } from '../types';
import { haversineKm } from '../data/analytics';
import { useLang } from '../i18n/LangContext';

interface DistanceCalcProps {
  alerts: Alert[];
}

export default function DistanceCalculator({ alerts }: DistanceCalcProps) {
  const { lang } = useLang();
  const [pointA, setPointA] = useState<{ lat: number; lng: number; name: string } | null>(null);
  const [pointB, setPointB] = useState<{ lat: number; lng: number; name: string } | null>(null);
  const [searchA, setSearchA] = useState('');
  const [searchB, setSearchB] = useState('');

  // Unique cities
  const cities = useMemo(() => {
    const map = new Map<string, { lat: number; lng: number; name: string; nameEn: string }>();
    for (const a of alerts) {
      if (!map.has(a.cityName)) {
        map.set(a.cityName, { lat: a.lat, lng: a.lng, name: a.cityName, nameEn: a.cityNameEn });
      }
    }
    return [...map.values()];
  }, [alerts]);

  const searchResults = (query: string) => {
    if (!query) return [];
    const q = query.toLowerCase();
    return cities.filter(c =>
      c.name.includes(q) || c.nameEn.toLowerCase().includes(q)
    ).slice(0, 8);
  };

  const distance = useMemo(() => {
    if (!pointA || !pointB) return null;
    return haversineKm(pointA.lat, pointA.lng, pointB.lat, pointB.lng);
  }, [pointA, pointB]);

  // Estimated flight times at typical speeds
  const flightTimes = useMemo(() => {
    if (!distance) return null;
    return {
      qassam: Math.round(distance / 0.2),     // ~200m/s → seconds
      grad: Math.round(distance / 0.6),        // ~600m/s
      fajr: Math.round(distance / 1.0),        // ~1000m/s
      ballistic: Math.round(distance / 2.0),   // ~2000m/s
    };
  }, [distance]);

  const CitySearch = ({ label, value, onSelect, search, setSearch }: {
    label: string; value: { name: string } | null;
    onSelect: (c: { lat: number; lng: number; name: string }) => void;
    search: string; setSearch: (s: string) => void;
  }) => (
    <div className="relative flex-1">
      <label className="text-[10px] text-gray-400 block mb-0.5">{label}</label>
      {value ? (
        <div className="flex items-center gap-1 bg-gray-100 rounded px-2 py-1.5 text-sm">
          <MapPin className="w-3.5 h-3.5 text-red-500" />
          <span className="flex-1">{lang === 'he' ? value.name : value.name}</span>
          <button onClick={() => onSelect(null!)} className="text-gray-400 hover:text-gray-600">
            <X className="w-3 h-3" />
          </button>
        </div>
      ) : (
        <>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={lang === 'he' ? 'בחר עיר...' : 'Select city...'}
            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-red-500"
          />
          {search && (
            <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-32 overflow-y-auto">
              {searchResults(search).map(c => (
                <button
                  key={c.name}
                  onClick={() => { onSelect(c); setSearch(''); }}
                  className="w-full text-start px-3 py-1 text-sm hover:bg-red-50"
                >
                  {lang === 'he' ? c.name : c.nameEn}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );

  return (
    <div className="bg-white rounded-lg shadow p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Ruler className="w-5 h-5 text-orange-600" />
        <h3 className="text-sm font-bold text-gray-800">
          {lang === 'he' ? 'מחשבון מרחק וזמן טיסה' : 'Distance & Flight Time Calculator'}
        </h3>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <CitySearch label={lang === 'he' ? 'נקודה א' : 'Point A'} value={pointA} onSelect={setPointA} search={searchA} setSearch={setSearchA} />
        <CitySearch label={lang === 'he' ? 'נקודה ב' : 'Point B'} value={pointB} onSelect={setPointB} search={searchB} setSearch={setSearchB} />
      </div>

      {distance !== null && (
        <div className="bg-gradient-to-br from-orange-50 to-yellow-50 rounded-lg p-3">
          <div className="text-center mb-2">
            <span className="text-2xl font-bold text-orange-700">{distance.toFixed(1)}</span>
            <span className="text-sm text-gray-500 ms-1">{lang === 'he' ? 'ק"מ' : 'km'}</span>
          </div>
          {flightTimes && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-white/70 rounded p-2">
                <div className="font-medium text-gray-700">Qassam</div>
                <div className="text-gray-500">~{flightTimes.qassam}{lang === 'he' ? ' שנ׳' : 's'}</div>
              </div>
              <div className="bg-white/70 rounded p-2">
                <div className="font-medium text-gray-700">Grad</div>
                <div className="text-gray-500">~{flightTimes.grad}{lang === 'he' ? ' שנ׳' : 's'}</div>
              </div>
              <div className="bg-white/70 rounded p-2">
                <div className="font-medium text-gray-700">Fajr-5</div>
                <div className="text-gray-500">~{flightTimes.fajr}{lang === 'he' ? ' שנ׳' : 's'}</div>
              </div>
              <div className="bg-white/70 rounded p-2">
                <div className="font-medium text-gray-700">{lang === 'he' ? 'טיל בליסטי' : 'Ballistic'}</div>
                <div className="text-gray-500">~{flightTimes.ballistic}{lang === 'he' ? ' שנ׳' : 's'}</div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
