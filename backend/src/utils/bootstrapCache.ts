const BOOTSTRAP_KEY = 'storefront:bootstrap';
const BOOTSTRAP_TTL_MS = 30_000;
const MAX_CACHE_ENTRIES = 250;

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

const cacheStore = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<unknown>>();

function setEntry(key: string, data: unknown, ttlMs: number): void {
  if (cacheStore.has(key)) {
    cacheStore.delete(key);
  } else if (cacheStore.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cacheStore.keys().next().value;
    if (oldestKey) cacheStore.delete(oldestKey);
  }
  cacheStore.set(key, {
    data,
    expiresAt: Date.now() + ttlMs,
  });
}

export function getCachedEntry<T>(key: string): T | null {
  const entry = cacheStore.get(key);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) {
    cacheStore.delete(key);
    return null;
  }
  return entry.data as T;
}

/**
 * Reads from the bounded in-memory cache or coalesces concurrent misses into a single DB loader call.
 */
export async function getOrComputeCached<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>
): Promise<T> {
  const cached = getCachedEntry<T>(key);
  if (cached !== null) {
    return cached;
  }

  const pending = inFlight.get(key);
  if (pending) {
    return pending as Promise<T>;
  }

  const promise = loader()
    .then((result) => {
      setEntry(key, result, ttlMs);
      return result;
    })
    .finally(() => {
      inFlight.delete(key);
    });

  inFlight.set(key, promise);
  return promise;
}

export function getCachedBootstrap<T>(): T | null {
  return getCachedEntry<T>(BOOTSTRAP_KEY);
}

export function setCachedBootstrap(data: unknown): void {
  setEntry(BOOTSTRAP_KEY, data, BOOTSTRAP_TTL_MS);
}

export function invalidateCachePrefix(prefix: string): void {
  for (const key of cacheStore.keys()) {
    if (key.startsWith(prefix)) {
      cacheStore.delete(key);
    }
  }
}

export function invalidateBootstrapCache(): void {
  cacheStore.clear();
}
