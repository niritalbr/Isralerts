import { useCallback, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { FilterState, DatePreset, AlertType } from '../types';
import { useLang } from '../i18n/LangContext';
import { t } from '../i18n/translations';

interface FilterPanelProps {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  zones: { name: string; nameEn: string }[];
}

const TYPE_COLORS: Record<AlertType, string> = {
  rocket: 'bg-red-500',
  drone: 'bg-purple-500',
  warning: 'bg-orange-500',
};

export default function FilterPanel({ filters, onChange, zones }: FilterPanelProps) {
  const { lang } = useLang();

  const presets: { key: DatePreset; label: string }[] = [
    { key: 'all', label: t('allTime', lang) },
    { key: 'oct7', label: t('sinceOct7', lang) },
    { key: 'im_klavia', label: t('imKlavia', lang) },
    { key: 'shaagat_haari', label: t('shaagatHaari', lang) },
    { key: 'last_year', label: t('lastYear', lang) },
    { key: 'last_month', label: t('lastMonth', lang) },
    { key: 'last_week', label: t('lastWeek', lang) },
    { key: 'last_24h', label: t('last24h', lang) },
    { key: 'custom', label: t('custom', lang) },
  ];

  const setPreset = useCallback((preset: DatePreset) => {
    const now = new Date();
    let dateFrom: string | null = null;
    const dateTo: string | null = null;

    switch (preset) {
      case 'all':
        break;
      case 'oct7':
        dateFrom = '2023-10-07';
        break;
      case 'im_klavia':
        dateFrom = '2025-06-13';
        onChange({ ...filters, preset, dateFrom: '2025-06-13', dateTo: '2025-06-24' });
        return;
      case 'shaagat_haari':
        dateFrom = '2026-02-28';
        break;
      case 'last_year': {
        const d = new Date(now);
        d.setFullYear(d.getFullYear() - 1);
        dateFrom = d.toISOString().slice(0, 10);
        break;
      }
      case 'last_month': {
        const d = new Date(now);
        d.setMonth(d.getMonth() - 1);
        dateFrom = d.toISOString().slice(0, 10);
        break;
      }
      case 'last_week': {
        const d = new Date(now);
        d.setDate(d.getDate() - 7);
        dateFrom = d.toISOString().slice(0, 10);
        break;
      }
      case 'last_24h': {
        const d = new Date(now);
        d.setDate(d.getDate() - 1);
        dateFrom = d.toISOString().slice(0, 10);
        break;
      }
      case 'custom':
        break;
    }

    onChange({ ...filters, preset, dateFrom, dateTo });
  }, [filters, onChange]);

  const toggleType = useCallback((type: AlertType) => {
    const current = filters.types;
    const next = current.includes(type)
      ? current.filter(t => t !== type)
      : [...current, type];
    onChange({ ...filters, types: next });
  }, [filters, onChange]);

  const toggleZone = useCallback((zone: string) => {
    const current = filters.zones;
    const next = current.includes(zone)
      ? current.filter(z => z !== zone)
      : [...current, zone];
    onChange({ ...filters, zones: next });
  }, [filters, onChange]);

  const clearAll = useCallback(() => {
    onChange({
      dateFrom: null,
      dateTo: null,
      types: [],
      zones: [],
      searchQuery: '',
      preset: 'all',
    });
  }, [onChange]);

  const hasFilters = filters.dateFrom || filters.dateTo || filters.types.length > 0 || filters.zones.length > 0 || filters.searchQuery;

  return (
    <div className="flex flex-col gap-4 p-4 bg-white rounded-xl shadow-sm border border-gray-100 overflow-y-auto max-h-[calc(100vh-120px)]">
      {/* Search */}
      <div className="relative">
        <Search className="absolute top-2.5 start-3 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={filters.searchQuery}
          onChange={(e) => onChange({ ...filters, searchQuery: e.target.value })}
          placeholder={t('search', lang)}
          className="w-full ps-9 pe-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-400"
          dir={lang === 'he' ? 'rtl' : 'ltr'}
        />
      </div>

      {/* Date Presets */}
      <div>
        <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">{t('dateRange', lang)}</h3>
        <div className="flex flex-wrap gap-1.5">
          {presets.map(p => (
            <button
              key={p.key}
              onClick={() => setPreset(p.key)}
              className={`px-2.5 py-1 text-xs rounded-full transition-colors ${
                filters.preset === p.key
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom date range */}
      {filters.preset === 'custom' && (
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="text-xs text-gray-500 mb-1 block">{t('from', lang)}</label>
            <DateInput
              value={filters.dateFrom}
              onChange={(v) => onChange({ ...filters, dateFrom: v })}
            />
          </div>
          <div className="flex-1">
            <label className="text-xs text-gray-500 mb-1 block">{t('to', lang)}</label>
            <DateInput
              value={filters.dateTo}
              onChange={(v) => onChange({ ...filters, dateTo: v })}
            />
          </div>
        </div>
      )}

      {/* Alert Types */}
      <div>
        <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">{t('alertTypes', lang)}</h3>
        <div className="flex flex-col gap-1.5">
          {([['rocket', t('rockets', lang)], ['drone', t('drones', lang)], ['warning', t('warnings', lang)]] as [AlertType, string][]).map(([type, label]) => (
            <label key={type} className="flex items-center gap-2 cursor-pointer text-sm">
              <input
                type="checkbox"
                checked={filters.types.length === 0 || filters.types.includes(type)}
                onChange={() => toggleType(type)}
                className="sr-only"
              />
              <span className={`w-4 h-4 rounded flex items-center justify-center border-2 transition-colors ${
                (filters.types.length === 0 || filters.types.includes(type))
                  ? `${TYPE_COLORS[type]} border-transparent`
                  : 'bg-white border-gray-300'
              }`}>
                {(filters.types.length === 0 || filters.types.includes(type)) && (
                  <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </span>
              {label}
            </label>
          ))}
        </div>
      </div>

      {/* Zones */}
      <div>
        <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">{t('zones', lang)}</h3>
        <div className="max-h-40 overflow-y-auto flex flex-col gap-1 border border-gray-100 rounded-lg p-2">
          {zones.map(z => (
            <label key={z.name} className="flex items-center gap-2 cursor-pointer text-xs hover:bg-gray-50 rounded px-1 py-0.5">
              <input
                type="checkbox"
                checked={filters.zones.includes(z.name)}
                onChange={() => toggleZone(z.name)}
                className="w-3 h-3 rounded border-gray-300 text-red-600 focus:ring-red-500"
              />
              <span className="truncate">{lang === 'he' ? z.name : z.nameEn}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Clear filters */}
      {hasFilters && (
        <button
          onClick={clearAll}
          className="flex items-center justify-center gap-1.5 px-3 py-2 text-sm bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg transition-colors"
        >
          <X className="w-3.5 h-3.5" />
          {t('clearFilters', lang)}
        </button>
      )}
    </div>
  );
}

/** dd/mm/yyyy text input that stores internally as YYYY-MM-DD */
function DateInput({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  // Convert YYYY-MM-DD → DD/MM/YYYY for display
  const toDisplay = (iso: string | null) => {
    if (!iso) return '';
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  };

  const [text, setText] = useState(toDisplay(value));

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value;
    // Auto-insert slashes: strip non-digits, then format
    const digits = raw.replace(/\D/g, '').slice(0, 8);
    let formatted = '';
    for (let i = 0; i < digits.length; i++) {
      if (i === 2 || i === 4) formatted += '/';
      formatted += digits[i];
    }
    setText(formatted);

    // Parse when complete (DD/MM/YYYY = 10 chars)
    if (formatted.length === 10) {
      const [dd, mm, yyyy] = formatted.split('/');
      const d = parseInt(dd, 10);
      const m = parseInt(mm, 10);
      const y = parseInt(yyyy, 10);
      if (d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 2000 && y <= 2099) {
        onChange(`${yyyy}-${mm}-${dd}`);
        return;
      }
    }
    if (formatted.length === 0) {
      onChange(null);
    }
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      value={text}
      onChange={handleChange}
      placeholder="DD/MM/YYYY"
      maxLength={10}
      className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20"
      dir="ltr"
    />
  );
}
