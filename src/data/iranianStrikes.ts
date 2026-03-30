import type { IranianStrike, PairedStrike, Alert } from '../types';

/**
 * Curated dataset of Iranian ballistic/drone strike operations.
 * Sources: Wikipedia, OSINT databases, news reports.
 */
export const IRANIAN_STRIKES: IranianStrike[] = [
  {
    id: 'night_of_power_2017',
    operationName: 'Night of Power',
    operationNameHe: 'לילת הכוח',
    operationNameFa: 'شب قدرت',
    date: '2017-06-18',
    endDate: null,
    targetCountries: ['Syria'],
    targetCountriesHe: ['סוריה'],
    executedBy: ['IRGC Aerospace Force'],
    weapons: [
      { type: 'ballistic_missile', name: 'Zolfaghar', count: 6, rangeKm: 700, warheadKg: 579 },
    ],
    totalProjectiles: 6,
    launchSites: ['Kermanshah'],
    targets: [
      { name: 'Deir ez-Zor', nameHe: 'דיר א-זור', lat: 35.33, lng: 40.14, description: 'ISIS positions in Deir ez-Zor province' },
    ],
    interceptionRate: null,
    killed: null,
    injured: null,
    damageUsd: null,
    context: 'Retaliatory strike against ISIS after Tehran parliament and Khomeini shrine attack (June 7, 2017). First IRGC ballistic missile use in combat since Iran-Iraq War.',
    contextHe: 'תקיפת תגמול נגד דאעש לאחר הפיגוע בפרלמנט טהרן ובמקדש ח\'ומייני (7 ביוני 2017). שימוש ראשון בטילים בליסטיים של משמרות המהפכה מאז מלחמת איראן-עיראק.',
    redAlertCorrelation: false,
    wikiUrl: 'https://en.wikipedia.org/wiki/2017_Iranian_missile_strikes_in_Syria',
  },
  {
    id: 'koy_sanjaq_2018',
    operationName: null,
    operationNameHe: null,
    operationNameFa: null,
    date: '2018-09-08',
    endDate: null,
    targetCountries: ['Iraq'],
    targetCountriesHe: ['עיראק'],
    executedBy: ['IRGC Aerospace Force'],
    weapons: [
      { type: 'ballistic_missile', name: 'Fateh-110', count: 7, rangeKm: 300, warheadKg: 450 },
    ],
    totalProjectiles: 7,
    launchSites: ['Kermanshah'],
    targets: [
      { name: 'Koy Sanjaq', nameHe: 'כוי סנג\'ק', lat: 36.08, lng: 44.63, description: 'Kurdistan Democratic Party of Iran (KDPI) headquarters' },
    ],
    interceptionRate: 0,
    killed: 15,
    injured: 50,
    damageUsd: null,
    context: 'Strike against Kurdish opposition party KDPI headquarters in Iraqi Kurdistan. Iran accused KDPI of cross-border attacks.',
    contextHe: 'תקיפת מטה מפלגת הדמוקרטית הכורדית של איראן (KDPI) בכורדיסטן עיראקית. איראן האשימה את KDPI בתקיפות חוצות גבול.',
    redAlertCorrelation: false,
    wikiUrl: 'https://en.wikipedia.org/wiki/2018_Iranian_strikes_on_Koya',
  },
  {
    id: 'erbil_2022',
    operationName: null,
    operationNameHe: null,
    operationNameFa: null,
    date: '2022-03-13',
    endDate: null,
    targetCountries: ['Iraq'],
    targetCountriesHe: ['עיראק'],
    executedBy: ['IRGC Aerospace Force'],
    weapons: [
      { type: 'ballistic_missile', name: 'Fateh-110', count: 12, rangeKm: 300, warheadKg: 450 },
    ],
    totalProjectiles: 12,
    launchSites: ['Tabriz'],
    targets: [
      { name: 'Erbil', nameHe: 'ארביל', lat: 36.19, lng: 44.01, description: 'Alleged Israeli intelligence facility near US consulate' },
    ],
    interceptionRate: 0,
    killed: 0,
    injured: 2,
    damageUsd: null,
    context: 'Iran targeted alleged Israeli intelligence facility in Erbil. IRGC claimed retaliation for Israeli strikes in Syria that killed IRGC members.',
    contextHe: 'איראן תקפה מתקן מודיעין ישראלי לכאורה בארביל. משמרות המהפכה טענו לתגמול על תקיפות ישראליות בסוריה שהרגו אנשי משמרות.',
    redAlertCorrelation: false,
    wikiUrl: 'https://en.wikipedia.org/wiki/2022_Iranian_attack_on_Erbil',
  },
  {
    id: 'kurdistan_campaign_2022',
    operationName: null,
    operationNameHe: null,
    operationNameFa: null,
    date: '2022-09-28',
    endDate: '2022-11-24',
    targetCountries: ['Iraq'],
    targetCountriesHe: ['עיראק'],
    executedBy: ['IRGC Aerospace Force', 'IRGC Ground Force'],
    weapons: [
      { type: 'ballistic_missile', name: 'Fateh-110', count: 24, rangeKm: 300, warheadKg: 450 },
      { type: 'drone', name: 'Shahed 136', count: 36, rangeKm: 2000 },
      { type: 'artillery', name: 'Artillery rockets', count: 70 },
    ],
    totalProjectiles: 130,
    launchSites: ['Kermanshah', 'West Azerbaijan'],
    targets: [
      { name: 'Erbil region', nameHe: 'אזור ארביל', lat: 36.19, lng: 44.01, description: 'Multiple Kurdish opposition sites' },
      { name: 'Sulaymaniyah region', nameHe: 'אזור סולימאנייה', lat: 35.56, lng: 45.44, description: 'Kurdish party bases' },
    ],
    interceptionRate: null,
    killed: 18,
    injured: 63,
    damageUsd: null,
    context: 'Multi-month campaign against Kurdish opposition groups in Iraqi Kurdistan during Mahsa Amini protests. Iran accused Kurdish parties of fomenting unrest.',
    contextHe: 'מסע תקיפות רב-חודשי נגד קבוצות אופוזיציה כורדיות בכורדיסטן עיראקית בזמן מחאות מהסא אמיני. איראן האשימה מפלגות כורדיות בעידוד המהומות.',
    redAlertCorrelation: false,
    wikiUrl: 'https://en.wikipedia.org/wiki/2022%E2%80%932023_Iranian_strikes_in_Iraqi_Kurdistan',
  },
  {
    id: 'iraq_syria_jan2024',
    operationName: null,
    operationNameHe: null,
    operationNameFa: null,
    date: '2024-01-15',
    endDate: '2024-01-16',
    targetCountries: ['Iraq', 'Syria'],
    targetCountriesHe: ['עיראק', 'סוריה'],
    executedBy: ['IRGC Aerospace Force'],
    weapons: [
      { type: 'ballistic_missile', name: 'Kheibar Shekan', count: 11, rangeKm: 1450, warheadKg: 500 },
      { type: 'ballistic_missile', name: 'Fateh-110', count: 5, rangeKm: 300, warheadKg: 450 },
    ],
    totalProjectiles: 16,
    launchSites: ['Isfahan', 'Kermanshah'],
    targets: [
      { name: 'Erbil', nameHe: 'ארביל', lat: 36.19, lng: 44.01, description: 'Alleged Mossad headquarters' },
      { name: 'Idlib', nameHe: 'אידליב', lat: 35.93, lng: 36.63, description: 'Alleged ISIS/HTS positions' },
    ],
    interceptionRate: null,
    killed: 5,
    injured: 8,
    damageUsd: null,
    context: 'IRGC targeted alleged Mossad HQ in Erbil and ISIS positions in Syria. Occurred amid regional escalation following Hamas-Israel war.',
    contextHe: 'משמרות המהפכה תקפו מטה מוסד לכאורה בארביל ועמדות דאעש בסוריה. התרחש בצל הסלמה אזורית בעקבות מלחמת חמאס-ישראל.',
    redAlertCorrelation: false,
    wikiUrl: 'https://en.wikipedia.org/wiki/January_2024_Iranian_missile_strikes',
  },
  {
    id: 'pakistan_jan2024',
    operationName: 'Marg Bar Sarmachar',
    operationNameHe: 'מרג בר סרמאצ\'אר',
    operationNameFa: 'مرگ بر سرمچار',
    date: '2024-01-16',
    endDate: null,
    targetCountries: ['Pakistan'],
    targetCountriesHe: ['פקיסטן'],
    executedBy: ['IRGC Aerospace Force'],
    weapons: [
      { type: 'ballistic_missile', name: 'Fateh-110', count: 3, rangeKm: 300, warheadKg: 450 },
      { type: 'drone', name: 'Shahed 136', count: 6, rangeKm: 2000 },
    ],
    totalProjectiles: 9,
    launchSites: ['Sistan-Baluchestan'],
    targets: [
      { name: 'Panjgur', nameHe: 'פנג\'ור', lat: 26.97, lng: 64.10, description: 'Alleged Jaish ul-Adl militant camp' },
    ],
    interceptionRate: null,
    killed: 2,
    injured: 3,
    damageUsd: null,
    context: 'Cross-border strike against Jaish ul-Adl (Sunni militant group). Caused severe diplomatic crisis; Pakistan recalled ambassador and retaliated with strikes into Iran.',
    contextHe: 'תקיפה חוצת גבול נגד ג\'ייש אל-עדל (קבוצה מיליטנטית סונית). גרמה למשבר דיפלומטי חמור; פקיסטן החזירה שגריר ותקפה חזרה לתוך איראן.',
    redAlertCorrelation: false,
    wikiUrl: 'https://en.wikipedia.org/wiki/2024_Iranian_strikes_in_Pakistan',
  },
  {
    id: 'true_promise_1',
    operationName: 'True Promise I',
    operationNameHe: 'הבטחה כנה I',
    operationNameFa: 'وعده صادق ۱',
    date: '2024-04-13',
    endDate: '2024-04-14',
    targetCountries: ['Israel'],
    targetCountriesHe: ['ישראל'],
    executedBy: ['IRGC Aerospace Force', 'Hezbollah', 'Houthis', 'Iraqi militias'],
    weapons: [
      { type: 'ballistic_missile', name: 'Emad', count: 110, rangeKm: 1700, warheadKg: 750 },
      { type: 'cruise_missile', name: 'Paveh', count: 36, rangeKm: 1650, warheadKg: 450 },
      { type: 'drone', name: 'Shahed 238', count: 185, rangeKm: 2000 },
    ],
    totalProjectiles: 331,
    launchSites: ['Isfahan', 'Tabriz', 'Kermanshah', 'Shiraz', 'Yemen', 'Lebanon', 'Iraq'],
    targets: [
      { name: 'Nevatim Airbase', nameHe: 'בסיס נבטים', lat: 31.21, lng: 35.01, description: 'Primary target — F-35 base in Negev' },
      { name: 'Ramon Airbase', nameHe: 'בסיס רמון', lat: 30.78, lng: 34.67, description: 'Secondary military target in Negev' },
    ],
    interceptionRate: 0.99,
    killed: 0,
    injured: 1,
    damageUsd: 1100000000,
    context: 'First-ever direct Iranian attack on Israel. Retaliation for Israeli strike on Iranian consulate in Damascus (April 1). 99% interception by Arrow-3, David\'s Sling, Iron Dome, and allied forces (US, UK, Jordan, France).',
    contextHe: 'המתקפה הישירה הראשונה של איראן על ישראל. תגמול על תקיפת הקונסוליה האיראנית בדמשק (1 באפריל). 99% יירוט על ידי חץ-3, קלע דוד, כיפת ברזל וכוחות בעלות ברית (ארה"ב, בריטניה, ירדן, צרפת).',
    redAlertCorrelation: true,
    wikiUrl: 'https://en.wikipedia.org/wiki/2024_Iranian_attack_on_Israel',
  },
  {
    id: 'true_promise_2',
    operationName: 'True Promise II',
    operationNameHe: 'הבטחה כנה II',
    operationNameFa: 'وعده صادق ۲',
    date: '2024-10-01',
    endDate: null,
    targetCountries: ['Israel'],
    targetCountriesHe: ['ישראל'],
    executedBy: ['IRGC Aerospace Force'],
    weapons: [
      { type: 'ballistic_missile', name: 'Fattah-1', count: 32, rangeKm: 1400, warheadKg: 500 },
      { type: 'ballistic_missile', name: 'Emad', count: 80, rangeKm: 1700, warheadKg: 750 },
      { type: 'ballistic_missile', name: 'Kheibar Shekan', count: 69, rangeKm: 1450, warheadKg: 500 },
    ],
    totalProjectiles: 181,
    launchSites: ['Isfahan', 'Tabriz', 'Kerman', 'Shiraz'],
    targets: [
      { name: 'Nevatim Airbase', nameHe: 'בסיס נבטים', lat: 31.21, lng: 35.01, description: 'F-35 base — minor runway damage reported' },
      { name: 'Tel Nof Airbase', nameHe: 'בסיס תל נוף', lat: 31.83, lng: 34.82, description: 'Central Israel military base' },
      { name: 'Mossad HQ (Glilot)', nameHe: 'מטה המוסד (גלילות)', lat: 32.15, lng: 34.78, description: 'Intelligence headquarters' },
    ],
    interceptionRate: 0.85,
    killed: 1,
    injured: 2,
    damageUsd: null,
    context: 'Retaliation for Israeli assassinations of Hezbollah leader Nasrallah (Sep 27) and Hamas leader Haniyeh (Jul 31). Used hypersonic Fattah-1 missiles for first time. Some impacts reported at Nevatim.',
    contextHe: 'תגמול על חיסולי מנהיג חיזבאללה נסראללה (27 בספט\') ומנהיג חמאס הנייה (31 ביולי). שימוש ראשון בטילים היפרסוניים פתח-1. דווח על פגיעות מסוימות בנבטים.',
    redAlertCorrelation: true,
    wikiUrl: 'https://en.wikipedia.org/wiki/October_2024_Iranian_attack_on_Israel',
  },
  {
    id: 'true_promise_3',
    operationName: 'True Promise III',
    operationNameHe: 'הבטחה כנה III',
    operationNameFa: 'وعده صادق ۳',
    date: '2025-06-14',
    endDate: '2025-06-15',
    targetCountries: ['Israel', 'Qatar'],
    targetCountriesHe: ['ישראל', 'קטר'],
    executedBy: ['IRGC Aerospace Force', 'Houthis'],
    weapons: [
      { type: 'ballistic_missile', name: 'Fattah-2', count: 50, rangeKm: 1500, warheadKg: 500 },
      { type: 'ballistic_missile', name: 'Kheibar Shekan', count: 60, rangeKm: 1450, warheadKg: 500 },
      { type: 'cruise_missile', name: 'Paveh', count: 50, rangeKm: 1650, warheadKg: 450 },
      { type: 'drone', name: 'Shahed 238', count: 200, rangeKm: 2000 },
    ],
    totalProjectiles: 360,
    launchSites: ['Isfahan', 'Tabriz', 'Kerman', 'Shiraz', 'Chabahar', 'Yemen'],
    targets: [
      { name: 'Ben Gurion Airport', nameHe: 'נמל התעופה בן גוריון', lat: 32.01, lng: 34.87, description: 'International airport' },
      { name: 'Nevatim Airbase', nameHe: 'בסיס נבטים', lat: 31.21, lng: 35.01, description: 'F-35 base' },
      { name: 'Al Udeid Airbase', nameHe: 'בסיס אל עודייד', lat: 25.12, lng: 51.31, description: 'US Air Force base in Qatar' },
    ],
    interceptionRate: 0.92,
    killed: 3,
    injured: 45,
    damageUsd: null,
    context: 'Largest Iranian operation to date. Retaliation for Israeli strikes on Iranian nuclear sites (June 2025 escalation). First attack to also target US base in Qatar. Two projectiles hit near Ben Gurion causing diversions.',
    contextHe: 'המבצע האיראני הגדול ביותר עד כה. תגמול על תקיפות ישראליות על אתרי גרעין איראניים (הסלמת יוני 2025). תקיפה ראשונה גם נגד בסיס אמריקאי בקטר. שני קליעים פגעו ליד בן גוריון וגרמו להסטת טיסות.',
    redAlertCorrelation: true,
    wikiUrl: 'https://en.wikipedia.org/wiki/June_2025_Iranian_attack_on_Israel',
  },
];

/** Iran's approximate centroid for arc visualization */
export const IRAN_CENTER = { lat: 32.43, lng: 53.69 };

/** All target countries with their approximate centroids */
export const TARGET_COUNTRIES: Record<string, { lat: number; lng: number }> = {
  'Israel': { lat: 31.5, lng: 34.8 },
  'Iraq': { lat: 33.3, lng: 44.4 },
  'Syria': { lat: 35.0, lng: 38.0 },
  'Pakistan': { lat: 30.4, lng: 69.3 },
  'Qatar': { lat: 25.3, lng: 51.2 },
};

/** Filter strikes by date range */
export function filterStrikesByDate(
  strikes: IranianStrike[],
  from: string | null,
  to: string | null
): IranianStrike[] {
  return strikes.filter(s => {
    if (from && s.date < from) return false;
    if (to && s.date > to) return false;
    return true;
  });
}

/** Group strikes by target country */
export function getStrikesByCountry(strikes: IranianStrike[]): Record<string, IranianStrike[]> {
  const result: Record<string, IranianStrike[]> = {};
  for (const s of strikes) {
    for (const c of s.targetCountries) {
      if (!result[c]) result[c] = [];
      result[c].push(s);
    }
  }
  return result;
}

/** Pair strikes with Red Alert data (for True Promise I/II/III) */
export function pairStrikesWithAlerts(
  strikes: IranianStrike[],
  alerts: Alert[]
): PairedStrike[] {
  return strikes
    .filter(s => s.redAlertCorrelation)
    .map(s => {
      const startDate = s.date;
      const endDate = s.endDate || s.date;
      const matched = alerts.filter(a => a.date >= startDate && a.date <= endDate);
      const cities = [...new Set(matched.map(a => a.cityName))];
      const zones = [...new Set(matched.map(a => a.zone))];

      const timestamps = matched.map(a => a.timestamp).sort((a, b) => a - b);
      const firstAlert = timestamps.length > 0 ? timestamps[0] : null;
      const lastAlert = timestamps.length > 0 ? timestamps[timestamps.length - 1] : null;
      const durationMin = firstAlert && lastAlert ? Math.round((lastAlert - firstAlert) / 60000) : null;

      // Average daily alerts in the 30 days before
      const d = new Date(startDate);
      d.setDate(d.getDate() - 30);
      const lookbackStart = d.toISOString().slice(0, 10);
      const preceding = alerts.filter(a => a.date >= lookbackStart && a.date < startDate);
      const avgDaily = preceding.length / 30;

      return {
        ...s,
        matchedAlerts: matched,
        alertCount: matched.length,
        citiesHit: cities,
        zonesHit: zones,
        firstAlertTime: firstAlert,
        lastAlertTime: lastAlert,
        durationMinutes: durationMin,
        avgDailyAlerts30d: avgDaily,
      };
    });
}

/** Total projectiles across all strikes */
export function getTotalProjectiles(strikes: IranianStrike[]): number {
  return strikes.reduce((sum, s) => sum + s.totalProjectiles, 0);
}

/** Get unique weapon types used */
export function getWeaponBreakdown(strikes: IranianStrike[]): { type: string; name: string; totalCount: number }[] {
  const map = new globalThis.Map<string, { type: string; name: string; totalCount: number }>();
  for (const s of strikes) {
    for (const w of s.weapons) {
      const key = w.name;
      if (!map.has(key)) {
        map.set(key, { type: w.type, name: w.name, totalCount: 0 });
      }
      map.get(key)!.totalCount += w.count;
    }
  }
  return [...map.values()].sort((a, b) => b.totalCount - a.totalCount);
}

/**
 * Load strikes from external JSON (for future updatability), 
 * falling back to built-in data.
 */
export async function loadIranianStrikes(): Promise<IranianStrike[]> {
  try {
    const res = await fetch('/data/iranian-strikes.json');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) return data;
    }
  } catch {
    // Fall back to built-in data
  }
  return IRANIAN_STRIKES;
}
