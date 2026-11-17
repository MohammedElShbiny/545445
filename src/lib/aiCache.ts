/**
 * Dual-layer AI Response Cache (In-Memory Map + Persistent LocalStorage LRU Cache)
 * Plus In-Flight Request Deduplication so concurrent identical queries never hit the API twice.
 */

interface CacheEntry<T> {
  value: T;
  timestamp: number;
  ttlMs: number;
}

const STORAGE_KEY = 'hero_ai_response_cache_v1';
const MAX_CACHE_ENTRIES = 200;

const memoryCache = new Map<string, CacheEntry<any>>();
const inflightRequests = new Map<string, Promise<any>>();
let storageHydrated = false;

function hydrateFromStorage() {
  if (storageHydrated || typeof window === 'undefined') return;
  storageHydrated = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      const now = Date.now();
      for (const [k, entry] of Object.entries<CacheEntry<any>>(parsed)) {
        if (entry && typeof entry.timestamp === 'number' && (now - entry.timestamp) < (entry.ttlMs || 604800000)) {
          memoryCache.set(k, entry);
        }
      }
    }
  } catch {
    // Ignore corrupted cache cleanly
  }
}

let persistTimer: ReturnType<typeof setTimeout> | null = null;
function schedulePersist() {
  if (typeof window === 'undefined') return;
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    try {
      // Evict oldest entries if exceeding cap
      if (memoryCache.size > MAX_CACHE_ENTRIES) {
        const sortedKeys = Array.from(memoryCache.entries())
          .sort((a, b) => a[1].timestamp - b[1].timestamp)
          .slice(0, memoryCache.size - MAX_CACHE_ENTRIES)
          .map(([k]) => k);
        for (const k of sortedKeys) {
          memoryCache.delete(k);
        }
      }
      const obj = Object.fromEntries(memoryCache.entries());
      localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
    } catch {
      // Handle quota limits gracefully
    }
  }, 250);
}

export function buildAiCacheKey(namespace: string, query: string, extra?: string): string {
  const normQuery = (query || '').trim().toLowerCase().replace(/\s+/g, ' ');
  return `${namespace}::${normQuery}${extra ? `::${extra.toLowerCase().trim()}` : ''}`;
}

export function getCachedAiResponse<T>(key: string): T | null {
  hydrateFromStorage();
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > entry.ttlMs) {
    memoryCache.delete(key);
    schedulePersist();
    return null;
  }
  return entry.value as T;
}

export function setCachedAiResponse<T>(key: string, value: T, ttlMs: number = 7 * 24 * 60 * 60 * 1000): void {
  if (value === null || value === undefined) return;
  hydrateFromStorage();
  memoryCache.set(key, {
    value,
    timestamp: Date.now(),
    ttlMs
  });
  schedulePersist();
}

export async function withAiCache<T>(
  key: string,
  fetcher: () => Promise<T | null>,
  ttlMs: number = 7 * 24 * 60 * 60 * 1000
): Promise<{ data: T | null; fromCache: boolean }> {
  const cached = getCachedAiResponse<T>(key);
  if (cached !== null) {
    return { data: cached, fromCache: true };
  }

  const existingInFlight = inflightRequests.get(key);
  if (existingInFlight) {
    const res = await existingInFlight;
    return { data: res, fromCache: true };
  }

  const promise = (async () => {
    try {
      const result = await fetcher();
      if (result !== null && result !== undefined) {
        setCachedAiResponse(key, result, ttlMs);
      }
      return result;
    } finally {
      inflightRequests.delete(key);
    }
  })();

  inflightRequests.set(key, promise);
  const data = await promise;
  return { data, fromCache: false };
}

export function clearAiCache(): void {
  memoryCache.clear();
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY);
  }
}
