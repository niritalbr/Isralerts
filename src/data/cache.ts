import type { Alert, CityInfo } from '../types';

const DB_NAME = 'redalert-cache';
const DB_VERSION = 1;
const STORE_META = 'meta';
const CACHE_SCHEMA = 4; // bump when Alert shape changes to invalidate stale cache
const STORE_ALERTS = 'alerts';
const STORE_CITIES = 'cities';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
      if (!db.objectStoreNames.contains(STORE_ALERTS)) {
        db.createObjectStore(STORE_ALERTS, { autoIncrement: true });
      }
      if (!db.objectStoreNames.contains(STORE_CITIES)) {
        db.createObjectStore(STORE_CITIES, { autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txGet<T>(db: IDBDatabase, store: string, key: string): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

function txGetAll<T>(db: IDBDatabase, store: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

export interface CachedData {
  alerts: Alert[];
  cities: CityInfo[];
  savedAt: number;
  alertCount: number;
}

export async function getCachedData(): Promise<CachedData | null> {
  try {
    const db = await openDB();
    const meta = await txGet<{ savedAt: number; alertCount: number; schema?: number }>(db, STORE_META, 'info');
    if (!meta || meta.schema !== CACHE_SCHEMA) {
      db.close();
      return null;
    }
    const alerts = await txGetAll<Alert>(db, STORE_ALERTS);
    const cities = await txGetAll<CityInfo>(db, STORE_CITIES);
    db.close();
    if (alerts.length === 0) return null;
    return { alerts, cities, savedAt: meta.savedAt, alertCount: meta.alertCount };
  } catch (e) {
    console.warn('IndexedDB cache read failed:', e);
    return null;
  }
}

export async function setCachedData(alerts: Alert[], cities: CityInfo[]): Promise<void> {
  try {
    const db = await openDB();
    // Clear and rewrite in a single transaction
    const tx = db.transaction([STORE_META, STORE_ALERTS, STORE_CITIES], 'readwrite');

    const alertStore = tx.objectStore(STORE_ALERTS);
    alertStore.clear();
    for (const alert of alerts) {
      alertStore.add(alert);
    }

    const cityStore = tx.objectStore(STORE_CITIES);
    cityStore.clear();
    for (const city of cities) {
      cityStore.add(city);
    }

    tx.objectStore(STORE_META).put(
      { savedAt: Date.now(), alertCount: alerts.length, schema: CACHE_SCHEMA },
      'info'
    );

    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    console.log(`Cached ${alerts.length} alerts + ${cities.length} cities to IndexedDB`);
  } catch (e) {
    console.warn('IndexedDB cache write failed:', e);
  }
}
