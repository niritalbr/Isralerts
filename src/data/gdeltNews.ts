/**
 * GDELT DOC API client for fetching Iran-related news volume and articles.
 * Uses IndexedDB caching with 24h TTL to avoid repeated API calls.
 */

const GDELT_BASE = 'https://api.gdeltproject.org/api/v2/doc/doc';
const CACHE_DB_NAME = 'gdelt-cache';
const CACHE_DB_VERSION = 1;
const CACHE_STORE = 'responses';
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

export interface GdeltTimelinePoint {
  date: string;
  value: number;
}

export interface GdeltArticle {
  title: string;
  url: string;
  date: string;
  source: string;
  image?: string;
}

function openCacheDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(CACHE_DB_NAME, CACHE_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(CACHE_STORE)) {
        db.createObjectStore(CACHE_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getCached<T>(key: string): Promise<T | null> {
  try {
    const db = await openCacheDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(CACHE_STORE, 'readonly');
      const req = tx.objectStore(CACHE_STORE).get(key);
      req.onsuccess = () => {
        const entry = req.result as { data: T; timestamp: number } | undefined;
        db.close();
        if (entry && Date.now() - entry.timestamp < CACHE_TTL) {
          resolve(entry.data);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => { db.close(); reject(req.error); };
    });
  } catch {
    return null;
  }
}

async function setCache<T>(key: string, data: T): Promise<void> {
  try {
    const db = await openCacheDB();
    const tx = db.transaction(CACHE_STORE, 'readwrite');
    tx.objectStore(CACHE_STORE).put({ data, timestamp: Date.now() }, key);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Caching is best-effort
  }
}

function formatGdeltDate(dateStr: string): string {
  // YYYY-MM-DD → YYYYMMDDHHMMSS
  return dateStr.replace(/-/g, '') + '000000';
}

/**
 * Fetch news volume timeline from GDELT for Iran-related missile/strike stories.
 */
export async function fetchGdeltTimeline(
  fromDate: string,
  toDate: string
): Promise<GdeltTimelinePoint[]> {
  const cacheKey = `timeline:${fromDate}:${toDate}`;
  const cached = await getCached<GdeltTimelinePoint[]>(cacheKey);
  if (cached) return cached;

  const query = encodeURIComponent('(Iran OR IRGC) (missile OR strike OR attack OR drone)');
  const startDate = formatGdeltDate(fromDate);
  const endDate = formatGdeltDate(toDate);

  const url = `${GDELT_BASE}?query=${query}&startdatetime=${startDate}&enddatetime=${endDate}&mode=TimelineVol&format=json`;

  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const json = await res.json();

    // GDELT TimelineVol returns { timeline: [{ series: [...], data: [{date, value}] }] }
    const timeline = json?.timeline?.[0]?.data;
    if (!Array.isArray(timeline)) return [];

    const points: GdeltTimelinePoint[] = timeline.map((d: { date: string; value: number }) => ({
      date: d.date,
      value: d.value,
    }));

    await setCache(cacheKey, points);
    return points;
  } catch {
    return [];
  }
}

/**
 * Fetch recent news articles from GDELT for a specific Iranian operation.
 */
export async function fetchGdeltArticles(
  operationName: string,
  fromDate: string,
  toDate: string,
  maxResults = 10
): Promise<GdeltArticle[]> {
  const cacheKey = `articles:${operationName}:${fromDate}:${toDate}`;
  const cached = await getCached<GdeltArticle[]>(cacheKey);
  if (cached) return cached;

  const query = encodeURIComponent(`"${operationName}" Iran`);
  const startDate = formatGdeltDate(fromDate);
  const endDate = formatGdeltDate(toDate);

  const url = `${GDELT_BASE}?query=${query}&startdatetime=${startDate}&enddatetime=${endDate}&mode=ArtList&maxrecords=${maxResults}&format=json`;

  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const json = await res.json();

    const articles = json?.articles;
    if (!Array.isArray(articles)) return [];

    const result: GdeltArticle[] = articles.map((a: { title?: string; url?: string; seendate?: string; domain?: string; socialimage?: string }) => ({
      title: a.title || '',
      url: a.url || '',
      date: a.seendate?.slice(0, 10) || '',
      source: a.domain || '',
      image: a.socialimage || undefined,
    }));

    await setCache(cacheKey, result);
    return result;
  } catch {
    return [];
  }
}
