export const CACHE_VERSION_STORAGE_KEY = 'gdd-cache-major-minor';

const SNAPSHOT_SITE_CONTENT_KEY = 'gdd-snapshot-site-content';
const SNAPSHOT_MAP_PREFIX = 'gdd-snapshot-map-';

/**
 * Extracts `major.minor` from a SemVer string (e.g. `0.4.3` -> `0.4`, `1.2.9` -> `1.2`).
 * Patch changes keep the same `major.minor` key.
 */
export function getMajorMinorVersion(version: string): string {
  const cleaned = version.trim().replace(/^v/i, '');
  const match = cleaned.match(/^(\d+)\.(\d+)(?:\.\d+)?/);
  if (match) {
    return `${match[1]}.${match[2]}`;
  }
  return cleaned;
}

/**
 * Flushes cached public snapshot entries in localStorage and Cache Storage
 * whenever the app's `major.minor` version changes (minor or major bump).
 * Preserves unrelated keys such as admin auth sessions.
 */
export function invalidateClientCachesOnMinorOrMajorChange(appVersion: string): boolean {
  if (typeof localStorage === 'undefined') return false;

  const nextKey = getMajorMinorVersion(appVersion);
  try {
    const prevKey = localStorage.getItem(CACHE_VERSION_STORAGE_KEY);
    if (prevKey === nextKey) {
      return false;
    }

    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (key === SNAPSHOT_SITE_CONTENT_KEY || key.startsWith(SNAPSHOT_MAP_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      localStorage.removeItem(key);
    }

    if (typeof caches !== 'undefined' && typeof caches.keys === 'function') {
      void caches.keys().then((cacheNames) => Promise.all(cacheNames.map((name) => caches.delete(name))));
    }

    localStorage.setItem(CACHE_VERSION_STORAGE_KEY, nextKey);
    return true;
  } catch {
    return false;
  }
}
