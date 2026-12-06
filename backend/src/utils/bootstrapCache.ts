const BOOTSTRAP_TTL_MS = 15_000;

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

let cachedEntry: CacheEntry | null = null;

export function getCachedBootstrap<T>(): T | null {
  if (!cachedEntry || Date.now() >= cachedEntry.expiresAt) {
    cachedEntry = null;
    return null;
  }
  return cachedEntry.data as T;
}

export function setCachedBootstrap(data: unknown): void {
  cachedEntry = {
    data,
    expiresAt: Date.now() + BOOTSTRAP_TTL_MS,
  };
}

export function invalidateBootstrapCache(): void {
  cachedEntry = null;
}
