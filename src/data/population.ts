import type { CityPopulation } from '../types';

// CBS / data.gov.il CKAN Datastore API — population by locality
const POPULATION_API = 'https://data.gov.il/api/3/action/datastore_search';
const RESOURCE_ID = '64edd0ee-3d5d-43ce-8562-c336c24dbc1f';

// Hardcoded major city populations as fallback (CBS 2024 estimates)
const FALLBACK_POPULATIONS: Record<string, number> = {
  'ירושלים': 983400, 'תל אביב - יפו': 474500, 'חיפה': 285400,
  'ראשון לציון': 262100, 'פתח תקווה': 257800, 'אשדוד': 231300,
  'נתניה': 228200, 'באר שבע': 214200, 'בני ברק': 210600,
  'חולון': 200600, 'רמת גן': 164300, 'אשקלון': 150600,
  'רחובות': 147300, 'בת ים': 133100, 'הרצליה': 103200,
  'כפר סבא': 102700, 'חדרה': 101600, 'מודיעין-מכבים-רעות': 99200,
  'לוד': 85300, 'רמלה': 82300, 'רעננה': 78200,
  'נצרת': 78000, 'הוד השרון': 63100, 'קריית אתא': 59400,
  'גבעתיים': 58300, 'אילת': 53400, 'עכו': 50400,
  'נהריה': 47500, 'קריית גת': 47000, 'דימונה': 36200,
  'שדרות': 29700, 'עפולה': 29500, 'נתיבות': 42600,
  'אופקים': 33700, 'ערד': 27600, 'קריית שמונה': 24500,
  'מטולה': 2000, 'שלומי': 7600, 'כרמיאל': 47800,
  'טבריה': 45400, 'צפת': 36800, 'מצפה רמון': 5300,
  'בית שאן': 19900, 'ביתר עילית': 65000, 'מודיעין עילית': 83300,
  'אום אל-פחם': 55900, 'סכנין': 30800, 'טייבה': 43500,
  'קלנסוואה': 23700, 'באקה-גת': 17000, 'טירה': 27000,
  'רהט': 71400, 'ירוחם': 12500, 'עראבה': 26600,
};

function normalizeHebrew(s: string): string {
  return s.replace(/[\u0591-\u05C7]/g, '').replace(/["\s-]+/g, ' ').trim();
}

export async function loadPopulationData(): Promise<CityPopulation[]> {
  try {
    // Try CBS API first
    const results: CityPopulation[] = [];
    let offset = 0;
    const limit = 1000;
    let total = Infinity;

    while (offset < total) {
      const url = `${POPULATION_API}?resource_id=${RESOURCE_ID}&limit=${limit}&offset=${offset}`;
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`CBS API error: ${resp.status}`);
      const json = await resp.json();

      if (!json.success) throw new Error('CBS API returned failure');

      total = json.result.total;
      const records = json.result.records as Array<Record<string, string | number>>;

      for (const rec of records) {
        // The dataset has Hebrew locality name and population count fields
        // Field names may vary — try common patterns
        const name = (rec['שם_ישוב'] || rec['שם ישוב'] || rec['locality_name'] || '') as string;
        const pop = Number(rec['סהכ'] || rec['סה"כ'] || rec['total'] || rec['population'] || 0);

        if (name && pop > 0) {
          results.push({
            name: name.trim(),
            nameEn: '',
            population: pop,
          });
        }
      }

      offset += limit;
      // Safety limit
      if (offset > 10000) break;
    }

    if (results.length > 0) {
      console.log(`Loaded population data for ${results.length} localities from CBS API`);
      return results;
    }

    throw new Error('No results from CBS API');
  } catch (e) {
    console.warn('CBS API failed, using fallback population data:', e);
    // Use hardcoded fallback
    return Object.entries(FALLBACK_POPULATIONS).map(([name, population]) => ({
      name,
      nameEn: '',
      population,
    }));
  }
}

/** Join population data onto city stats by matching Hebrew names */
export function joinPopulation(
  cityNames: Map<string, number>, // cityName → total alerts
  populations: CityPopulation[],
): Map<string, { population: number; alertsPerCapita: number }> {
  const popByNorm = new Map<string, number>();
  for (const p of populations) {
    popByNorm.set(normalizeHebrew(p.name), p.population);
  }

  const result = new Map<string, { population: number; alertsPerCapita: number }>();
  for (const [cityName, alertCount] of cityNames) {
    const norm = normalizeHebrew(cityName);
    let pop = popByNorm.get(norm);

    // Fuzzy match
    if (!pop) {
      for (const [normPop, p] of popByNorm) {
        if (norm.includes(normPop) || normPop.includes(norm)) {
          pop = p;
          break;
        }
      }
    }

    if (pop) {
      result.set(cityName, {
        population: pop,
        alertsPerCapita: alertCount / pop,
      });
    }
  }

  return result;
}
