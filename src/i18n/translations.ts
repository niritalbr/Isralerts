import type { Lang } from '../types';

const translations = {
  // App title
  appTitle: { he: 'מפת היסטוריית התרעות', en: 'Red Alert History Map' },
  appSubtitle: { he: 'נתוני פיקוד העורף ההיסטוריים', en: 'Historical Pikud HaOref Data' },

  // Loading
  loading: { he: 'טוען נתונים...', en: 'Loading data...' },
  loadingEvents: { he: 'טוען אירועים...', en: 'Loading events...' },
  loadingCities: { he: 'טוען ערים...', en: 'Loading cities...' },
  loadingAreas: { he: 'טוען אזורים...', en: 'Loading areas...' },
  processingData: { he: 'מעבד נתונים...', en: 'Processing data...' },
  loadingShelterData: { he: 'טוען נתוני זמן מקלט...', en: 'Loading shelter time data...' },
  loadError: { he: 'שגיאה בטעינת הנתונים', en: 'Error loading data' },
  retry: { he: 'נסה שוב', en: 'Retry' },

  // Stats
  totalAlerts: { he: 'סה"כ התרעות', en: 'Total Alerts' },
  totalCities: { he: 'ערים שהותרעו', en: 'Cities Alerted' },
  totalRockets: { he: 'רקטות וטילים', en: 'Rockets & Missiles' },
  totalDrones: { he: 'כלי טיס עויינים', en: 'Hostile UAVs' },
  totalWarnings: { he: 'התרעות נוספות', en: 'Other Warnings' },
  peakHour: { he: 'שעת שיא', en: 'Peak Hour' },
  topCity: { he: 'העיר המותרעת ביותר', en: 'Most Alerted City' },
  topZone: { he: 'האזור המותרע ביותר', en: 'Most Alerted Zone' },

  // Filters
  filters: { he: 'סינון', en: 'Filters' },
  dateRange: { he: 'טווח תאריכים', en: 'Date Range' },
  from: { he: 'מתאריך', en: 'From' },
  to: { he: 'עד תאריך', en: 'To' },
  alertTypes: { he: 'סוגי התרעה', en: 'Alert Types' },
  rockets: { he: 'רקטות', en: 'Rockets' },
  drones: { he: 'כלי טיס', en: 'Drones' },
  warnings: { he: 'התרעות', en: 'Warnings' },
  zones: { he: 'אזורים', en: 'Zones' },
  allZones: { he: 'כל האזורים', en: 'All Zones' },
  search: { he: 'חיפוש עיר...', en: 'Search city...' },
  clearFilters: { he: 'נקה סינון', en: 'Clear Filters' },

  // Date presets
  allTime: { he: 'כל הזמנים', en: 'All Time' },
  sinceOct7: { he: 'מ-7 באוקטובר', en: 'Since Oct 7' },
  imKlavia: { he: 'עם כלביא', en: 'Im Klavia' },
  shaagatHaari: { he: 'שאגת הארי', en: 'Shaagat HaAri' },
  lastYear: { he: 'שנה אחרונה', en: 'Last Year' },
  lastMonth: { he: 'חודש אחרון', en: 'Last Month' },
  lastWeek: { he: 'שבוע אחרון', en: 'Last Week' },
  last24h: { he: '24 שעות אחרונות', en: 'Last 24h' },
  custom: { he: 'מותאם אישית', en: 'Custom' },

  // Map controls
  heatmap: { he: 'מפת חום', en: 'Heatmap' },
  points: { he: 'נקודות', en: 'Points' },
  satellite: { he: 'לוויין', en: 'Satellite' },
  mapView: { he: 'תצוגת מפה', en: 'Map View' },

  // Tables
  city: { he: 'עיר', en: 'City' },
  zone: { he: 'אזור', en: 'Zone' },
  total: { he: 'סה"כ', en: 'Total' },
  shelterTime: { he: 'זמן מיגון', en: 'Shelter Time' },
  accumulatedShelter: { he: 'זמן מצטבר במקלט', en: 'Time in Shelter' },
  seconds: { he: 'שניות', en: 'seconds' },
  cityStats: { he: 'סטטיסטיקות לפי עיר', en: 'Statistics by City' },
  zoneStats: { he: 'סטטיסטיקות לפי אזור', en: 'Statistics by Zone' },

  // Charts
  alertsByHour: { he: 'התרעות לפי שעה', en: 'Alerts by Hour' },
  alertsByDay: { he: 'התרעות לפי יום בשבוע', en: 'Alerts by Day of Week' },
  alertsOverTime: { he: 'התרעות לאורך זמן', en: 'Alerts Over Time' },
  topCities: { he: 'הערים המותרעות ביותר', en: 'Most Targeted Cities' },
  alertTypeDistribution: { he: 'התפלגות סוגי התרעה', en: 'Alert Type Distribution' },
  hourlyHeatmap: { he: 'מפת חום שעתית', en: 'Hourly Heatmap' },

  // Days
  sunday: { he: 'ראשון', en: 'Sun' },
  monday: { he: 'שני', en: 'Mon' },
  tuesday: { he: 'שלישי', en: 'Tue' },
  wednesday: { he: 'רביעי', en: 'Wed' },
  thursday: { he: 'חמישי', en: 'Thu' },
  friday: { he: 'שישי', en: 'Fri' },
  saturday: { he: 'שבת', en: 'Sat' },

  // Tabs
  map: { he: 'מפה', en: 'Map' },
  statistics: { he: 'סטטיסטיקות', en: 'Statistics' },
  table: { he: 'טבלה', en: 'Table' },

  // City detail
  cityDetail: { he: 'פרטי עיר', en: 'City Details' },
  alertTimeline: { he: 'ציר זמן', en: 'Timeline' },
  close: { he: 'סגור', en: 'Close' },

  // Footer
  lastUpdated: { he: 'עדכון אחרון', en: 'Last Updated' },
  dataSource: { he: 'מקור נתונים: פיקוד העורף', en: 'Data source: Pikud HaOref' },
  cachedLoad: { he: '⚡ נטען ממטמון מקומי', en: '⚡ Loaded from cache' },
  disclaimer: {
    he: 'לוח מחוונים זה מיועד למטרות מידע בלבד. אינו מערכת התרעה בזמן אמת.',
    en: 'This dashboard is for informational purposes only. Not a real-time alerting system.'
  },

  // Iran Strikes tab
  iranStrikes: { he: 'מתקפות איראן', en: 'Iran Strikes' },

  // Misc
  alerts: { he: 'התרעות', en: 'alerts' },
  noData: { he: 'אין נתונים', en: 'No data' },
  sec: { he: 'שנ׳', en: 'sec' },
} as const;

export type TranslationKey = keyof typeof translations;

export function t(key: TranslationKey, lang: Lang): string {
  return translations[key]?.[lang] ?? key;
}

export function getDayNames(lang: Lang): string[] {
  return [
    t('sunday', lang),
    t('monday', lang),
    t('tuesday', lang),
    t('wednesday', lang),
    t('thursday', lang),
    t('friday', lang),
    t('saturday', lang),
  ];
}
