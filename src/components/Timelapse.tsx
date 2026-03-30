import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { Play, Pause, SkipBack, SkipForward, FastForward, X } from 'lucide-react';
import type { Alert } from '../types';
import { useLang } from '../i18n/LangContext';
import { t } from '../i18n/translations';
import { OPERATIONS } from '../data/operations';

type TimelapseMode = 'cumulative' | 'realtime';
type TimelapseGranularity = 'day' | 'hour';

export interface TimelapseProps {
  alerts: Alert[];
  /** Cumulative mode: show alerts from first to this timestamp */
  onTimeFilter: (from: number, to: number) => void;
  /** Realtime mode: show only these specific alerts (active during current frame). null = not in realtime mode */
  onActiveAlerts?: (alerts: Alert[] | null) => void;
  onReset: () => void;
}

const SPEEDS = [1, 2, 5, 10, 25, 50];

interface Bucket {
  key: string;       // "2023-10-07" or "2023-10-07 14:00"
  label: string;     // display label
  timestamp: number; // start ms of bucket
  endMs: number;     // end ms of bucket
  count: number;
  alerts: Alert[];
}

export default function Timelapse({ alerts, onTimeFilter, onActiveAlerts, onReset }: TimelapseProps) {
  const { lang } = useLang();
  const [playing, setPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [mode, setMode] = useState<TimelapseMode>('cumulative');
  const [granularity, setGranularity] = useState<TimelapseGranularity>('day');
  const timerRef = useRef<number | null>(null);

  // Sort alerts by timestamp once
  const sortedAlerts = useMemo(() =>
    [...alerts].sort((a, b) => a.timestamp - b.timestamp),
    [alerts]
  );

  // Build buckets based on granularity
  const buckets = useMemo(() => {
    const map = new globalThis.Map<string, Bucket>();
    for (const a of sortedAlerts) {
      let key: string;
      let label: string;
      let startMs: number;
      let endMs: number;

      if (granularity === 'hour') {
        const hour = a.time.split(':')[0];
        key = `${a.date} ${hour}`;
        label = `${a.date} ${hour}:00`;
        const d = new Date(a.date + 'T' + hour + ':00:00');
        startMs = d.getTime();
        endMs = startMs + 3600_000 - 1;
      } else {
        key = a.date;
        label = a.date;
        const d = new Date(a.date + 'T00:00:00');
        startMs = d.getTime();
        endMs = startMs + 86400_000 - 1;
      }

      if (!map.has(key)) {
        map.set(key, { key, label, timestamp: startMs, endMs, count: 0, alerts: [] });
      }
      const b = map.get(key)!;
      b.count++;
      b.alerts.push(a);
    }
    return [...map.values()].sort((a, b) => a.timestamp - b.timestamp);
  }, [sortedAlerts, granularity]);

  const currentBucket = buckets[currentIdx];
  const total = buckets.length;
  const progress = total > 1 ? (currentIdx / (total - 1)) * 100 : 0;

  // Cumulative count
  const cumulative = useMemo(() => {
    let sum = 0;
    for (let i = 0; i <= currentIdx && i < total; i++) {
      sum += buckets[i].count;
    }
    return sum;
  }, [buckets, currentIdx, total]);

  // Accumulated shelter time up to current bucket
  const cumulativeShelterSec = useMemo(() => {
    let sum = 0;
    for (let i = 0; i <= currentIdx && i < total; i++) {
      for (const a of buckets[i].alerts) sum += a.shelterTime;
    }
    return sum;
  }, [buckets, currentIdx, total]);

  const shelterLabel = useMemo(() => {
    const s = cumulativeShelterSec;
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (d > 0) return `${d.toLocaleString()}d ${h}h`;
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  }, [cumulativeShelterSec]);

  // Find current operation
  const currentOp = useMemo(() => {
    if (!currentBucket) return null;
    const dateStr = currentBucket.key.slice(0, 10); // YYYY-MM-DD
    return OPERATIONS.find(op => dateStr >= op.startDate && dateStr <= op.endDate) || null;
  }, [currentBucket]);

  // Active alerts for realtime mode: alerts that have fired and whose shelter time hasn't expired
  const activeAlerts = useMemo(() => {
    if (mode !== 'realtime' || !currentBucket) return [];
    const now = currentBucket.endMs;
    // Collect alerts from buckets up to some lookback window
    const result: Alert[] = [];
    // Max shelter time is ~180s, but we check per-alert
    for (let i = currentIdx; i >= 0; i--) {
      const b = buckets[i];
      // If this bucket's end + max possible shelter time < currentBucket start, stop looking
      if (b.endMs + 600_000 < currentBucket.timestamp) break;
      for (const a of b.alerts) {
        const alertEnd = a.timestamp + a.countdown * 1000;
        if (a.timestamp <= now && alertEnd >= currentBucket.timestamp) {
          result.push(a);
        }
      }
    }
    return result;
  }, [mode, currentBucket, buckets, currentIdx]);

  const stop = useCallback(() => {
    setPlaying(false);
    if (timerRef.current) {
      cancelAnimationFrame(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const tick = useCallback(() => {
    setCurrentIdx(prev => {
      const next = prev + 1;
      if (next >= total) {
        stop();
        return prev;
      }
      return next;
    });
  }, [total, stop]);

  // Animation loop
  useEffect(() => {
    if (!playing) return;
    const interval = 200 / SPEEDS[speedIdx];
    let lastTick = performance.now();
    function loop(now: number) {
      if (now - lastTick >= interval) {
        lastTick = now;
        tick();
      }
      timerRef.current = requestAnimationFrame(loop);
    }
    timerRef.current = requestAnimationFrame(loop);
    return () => { if (timerRef.current) cancelAnimationFrame(timerRef.current); };
  }, [playing, speedIdx, tick]);

  // Update parent whenever currentIdx / mode changes
  useEffect(() => {
    if (total === 0 || !currentBucket) return;

    if (mode === 'cumulative') {
      onTimeFilter(buckets[0].timestamp, currentBucket.endMs);
      onActiveAlerts?.(null); // signal: not in realtime mode
    } else {
      // Realtime mode — tell parent the time window + active alerts
      onTimeFilter(currentBucket.timestamp, currentBucket.endMs);
      onActiveAlerts?.(activeAlerts);
    }
  }, [currentIdx, mode, total, buckets, currentBucket, activeAlerts, onTimeFilter, onActiveAlerts]);

  const handleSlider = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCurrentIdx(parseInt(e.target.value, 10));
  };

  const handleReset = () => {
    stop();
    setCurrentIdx(0);
    onReset();
  };

  const skipAmount = granularity === 'hour' ? 24 : 7;
  const skipLabel = granularity === 'hour'
    ? (lang === 'he' ? 'דלג 24 שעות' : 'Skip 24h')
    : (lang === 'he' ? 'דלג 7 ימים' : 'Skip 7 days');

  if (total === 0) return null;

  return (
    <div className="bg-white/95 backdrop-blur-sm rounded-lg shadow-lg p-2 sm:p-3 space-y-2">
      {/* Mode & Granularity toggles */}
      <div className="flex items-center justify-between gap-2 text-[11px] flex-wrap">
        <div className="flex gap-1">
          {(['cumulative', 'realtime'] as TimelapseMode[]).map(m => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-2 py-0.5 rounded transition-colors ${
                mode === m
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {m === 'cumulative'
                ? (lang === 'he' ? 'מצטבר' : 'Cumulative')
                : (lang === 'he' ? 'זמן אמת' : 'Realtime')}
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          {(['day', 'hour'] as TimelapseGranularity[]).map(g => (
            <button
              key={g}
              onClick={() => { setGranularity(g); setCurrentIdx(0); }}
              className={`px-2 py-0.5 rounded transition-colors ${
                granularity === g
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {g === 'day'
                ? (lang === 'he' ? 'יומי' : 'Daily')
                : (lang === 'he' ? 'שעתי' : 'Hourly')}
            </button>
          ))}
        </div>
        <button
          onClick={handleReset}
          className="p-1 rounded hover:bg-gray-100 text-gray-400"
          title={lang === 'he' ? 'סגור' : 'Close'}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Progress bar */}
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-mono text-gray-400 w-[70px] truncate hidden sm:inline">{buckets[0]?.label}</span>
        <input
          type="range"
          min={0}
          max={total - 1}
          value={currentIdx}
          onChange={handleSlider}
          className="flex-1 h-1.5 accent-red-600"
        />
        <span className="text-[10px] font-mono text-gray-400 w-[70px] text-end truncate hidden sm:inline">
          {buckets[total - 1]?.label}
        </span>
      </div>

      {/* Info row */}
      <div className="flex items-center justify-between flex-wrap gap-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-bold text-gray-900">
            {currentBucket?.label || ''}
          </span>
          {mode === 'cumulative' ? (
            <>
              <span className="text-xs text-gray-400">
                {currentBucket?.count.toLocaleString()} {t('alerts', lang)} {granularity === 'day' ? (lang === 'he' ? 'ביום' : 'today') : (lang === 'he' ? 'בשעה' : 'this hour')}
              </span>
              <span className="text-xs text-gray-400">
                ({cumulative.toLocaleString()} {lang === 'he' ? 'מצטבר' : 'total'})
              </span>
            </>
          ) : (
            <span className="text-xs text-orange-600 font-medium">
              {activeAlerts.length.toLocaleString()} {lang === 'he' ? 'התרעות פעילות' : 'active alerts'}
            </span>
          )}
          <span className="text-xs text-emerald-600">
            🛡️ {shelterLabel} {lang === 'he' ? 'במקלט' : 'in shelter'}
          </span>
        </div>
        {currentOp && (
          <span
            className="text-xs font-semibold px-2 py-0.5 rounded"
            style={{ backgroundColor: currentOp.color + '22', color: currentOp.color }}
          >
            {lang === 'he' ? currentOp.nameHe : currentOp.nameEn}
          </span>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-2">
        <button
          onClick={() => setCurrentIdx(0)}
          className="p-1.5 rounded hover:bg-gray-100 text-gray-600"
          title="Reset"
        >
          <SkipBack className="w-4 h-4" />
        </button>
        <button
          onClick={() => playing ? stop() : setPlaying(true)}
          className="p-2 rounded-full bg-red-600 text-white hover:bg-red-700 shadow"
        >
          {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
        </button>
        <button
          onClick={() => setCurrentIdx(Math.min(currentIdx + skipAmount, total - 1))}
          className="p-1.5 rounded hover:bg-gray-100 text-gray-600"
          title={skipLabel}
        >
          <SkipForward className="w-4 h-4" />
        </button>
        <button
          onClick={() => setSpeedIdx((speedIdx + 1) % SPEEDS.length)}
          className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-gray-100 hover:bg-gray-200 text-gray-700"
        >
          <FastForward className="w-3.5 h-3.5" />
          {SPEEDS[speedIdx]}x
        </button>
      </div>

      {/* Operation timeline markers */}
      <div className="relative h-2.5 bg-gray-100 rounded overflow-hidden">
        {OPERATIONS.map(op => {
          const startPct = getDatePercent(op.startDate, buckets);
          const endPct = getDatePercent(op.endDate, buckets);
          if (startPct === null || endPct === null) return null;
          return (
            <div
              key={op.id}
              className="absolute top-0 h-full opacity-40 hover:opacity-70 transition-opacity"
              style={{
                left: `${startPct}%`,
                width: `${Math.max(0.5, endPct - startPct)}%`,
                backgroundColor: op.color,
              }}
              title={lang === 'he' ? op.nameHe : op.nameEn}
            />
          );
        })}
        <div
          className="absolute top-0 w-0.5 h-full bg-red-600"
          style={{ left: `${progress}%` }}
        />
      </div>
    </div>
  );
}

function getDatePercent(date: string, buckets: Bucket[]): number | null {
  if (buckets.length < 2) return null;
  const first = buckets[0].key.slice(0, 10);
  const last = buckets[buckets.length - 1].key.slice(0, 10);
  if (date < first) return 0;
  if (date > last) return 100;
  const idx = buckets.findIndex(b => b.key.slice(0, 10) >= date);
  if (idx < 0) return 100;
  return (idx / (buckets.length - 1)) * 100;
}
