export const CACHE_VERSION_STORAGE_KEY = 'gdd-cache-major-minor';
export const APP_VERSION_STORAGE_KEY = 'gdd-cache-app-version';
export const RELOAD_GUARD_STORAGE_KEY = 'gdd-reloaded-for-version';

const SNAPSHOT_SITE_CONTENT_KEY = 'gdd-snapshot-site-content';
const SNAPSHOT_MAP_PREFIX = 'gdd-snapshot-map-';

/**
 * Strips leading `v` and surrounding whitespace from a SemVer string.
 */
export function normalizeAppVersion(version: string): string {
  return version.trim().replace(/^v/i, '');
}

/**
 * Extracts `major.minor` from a SemVer string (e.g. `0.4.3` -> `0.4`, `1.2.9` -> `1.2`).
 * Patch changes keep the same `major.minor` key.
 */
export function getMajorMinorVersion(version: string): string {
  const cleaned = normalizeAppVersion(version);
  const match = cleaned.match(/^(\d+)\.(\d+)(?:\.\d+)?/);
  if (match) {
    return `${match[1]}.${match[2]}`;
  }
  return cleaned;
}

async function flushClientPublicCaches(): Promise<void> {
  if (typeof localStorage !== 'undefined') {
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
  }

  if (typeof caches !== 'undefined' && typeof caches.keys === 'function') {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames.map((name) => caches.delete(name)));
  }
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

    void flushClientPublicCaches().catch(() => {});
    localStorage.setItem(CACHE_VERSION_STORAGE_KEY, nextKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Flushes cached public snapshot entries in localStorage and Cache Storage
 * whenever the full SemVer version changes (patch, minor, or major update).
 * Preserves unrelated keys such as admin auth sessions.
 */
export function invalidateClientCachesOnVersionChange(appVersion: string): boolean {
  if (typeof localStorage === 'undefined') return false;

  const nextVersion = normalizeAppVersion(appVersion);
  try {
    const prevVersion = localStorage.getItem(APP_VERSION_STORAGE_KEY);
    if (prevVersion === nextVersion) {
      return false;
    }

    void flushClientPublicCaches().catch(() => {});
    localStorage.setItem(APP_VERSION_STORAGE_KEY, nextVersion);
    localStorage.setItem(CACHE_VERSION_STORAGE_KEY, getMajorMinorVersion(nextVersion));
    return true;
  } catch {
    return false;
  }
}

export interface CheckForUpdateOptions {
  fetchImpl?: typeof fetch;
  reload?: () => void;
  now?: number;
}

/**
 * Checks `/version.json` with `cache: 'no-store'`. When a different version is
 * deployed, flushes public caches and triggers a single reload per target version
 * per session (guarded by `sessionStorage` to prevent reload loops).
 */
export async function checkForAppUpdateAndReload(
  currentVersion: string,
  options: CheckForUpdateOptions = {}
): Promise<boolean> {
  const fetchFn = options.fetchImpl ?? (typeof fetch === 'function' ? fetch : undefined);
  if (!fetchFn) return false;

  const reloadFn =
    options.reload ??
    (() => {
      if (typeof window !== 'undefined' && typeof window.location?.reload === 'function') {
        window.location.reload();
      }
    });
  const now = options.now ?? Date.now();
  const normalizedCurrent = normalizeAppVersion(currentVersion);

  try {
    const res = await fetchFn(`/version.json?t=${now}`, { cache: 'no-store' });
    if (!res.ok) return false;
    const contentType = res.headers?.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('application/json')) return false;

    const data = (await res.json()) as { version?: unknown };
    const rawRemote = typeof data?.version === 'string' ? data.version : '';
    const remoteVersion = normalizeAppVersion(rawRemote);
    if (!remoteVersion) return false;

    if (remoteVersion === normalizedCurrent) {
      try {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.removeItem(RELOAD_GUARD_STORAGE_KEY);
        }
      } catch {
        // Ignore storage errors
      }
      return false;
    }

    try {
      if (typeof sessionStorage !== 'undefined') {
        if (sessionStorage.getItem(RELOAD_GUARD_STORAGE_KEY) === remoteVersion) {
          return false;
        }
        sessionStorage.setItem(RELOAD_GUARD_STORAGE_KEY, remoteVersion);
      }
    } catch {
      // If sessionStorage is blocked, avoid unbounded reload loops
      return false;
    }

    await flushClientPublicCaches().catch(() => {});
    reloadFn();
    return true;
  } catch {
    return false;
  }
}

/**
 * Re-checks `/version.json` when a backgrounded tab becomes visible again,
 * throttled to at most once per `minIntervalMs` (default 5 minutes).
 */
export function installAutoUpdateOnVisibility(
  currentVersion: string,
  minIntervalMs = 5 * 60 * 1000
): () => void {
  if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') {
    return () => {};
  }

  let lastCheck = Date.now();
  const handleVisibility = () => {
    if (document.visibilityState !== 'visible') return;
    const now = Date.now();
    if (now - lastCheck < minIntervalMs) return;
    lastCheck = now;
    void checkForAppUpdateAndReload(currentVersion, { now });
  };

  document.addEventListener('visibilitychange', handleVisibility);
  return () => {
    document.removeEventListener('visibilitychange', handleVisibility);
  };
}
