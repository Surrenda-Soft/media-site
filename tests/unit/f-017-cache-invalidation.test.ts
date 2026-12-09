import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  CACHE_VERSION_STORAGE_KEY,
  getMajorMinorVersion,
  invalidateClientCachesOnMinorOrMajorChange,
} from '../../src/services/cacheBust.ts';

function installMockStorage(initial: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(initial));
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      get length() {
        return data.size;
      },
      key: (index: number) => Array.from(data.keys())[index] ?? null,
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        data.set(key, value);
      },
      removeItem: (key: string) => {
        data.delete(key);
      },
      clear: () => {
        data.clear();
      },
    },
    configurable: true,
  });
  return data;
}

test('getMajorMinorVersion extracts major.minor and ignores patch increments', () => {
  assert.equal(getMajorMinorVersion('0.4.3'), '0.4');
  assert.equal(getMajorMinorVersion('0.4.4'), '0.4');
  assert.equal(getMajorMinorVersion('0.5.0'), '0.5');
  assert.equal(getMajorMinorVersion('1.0.0'), '1.0');
  assert.equal(getMajorMinorVersion('v2.3.7'), '2.3');
});

test('invalidateClientCachesOnMinorOrMajorChange skips patch bumps and flushes on minor or major changes', () => {
  const store = installMockStorage({
    [CACHE_VERSION_STORAGE_KEY]: '0.4',
    'gdd-snapshot-site-content': '{"cachedAt":1,"data":{}}',
    'gdd-snapshot-map-2026': '{"cachedAt":1,"data":{}}',
    'gdd-admin-session': '{"email":"admin@example.com"}',
  });

  // Patch bump: 0.4.3 -> 0.4.4 keeps caches intact
  const flushedOnPatch = invalidateClientCachesOnMinorOrMajorChange('0.4.4');
  assert.equal(flushedOnPatch, false);
  assert.ok(store.has('gdd-snapshot-site-content'));
  assert.ok(store.has('gdd-snapshot-map-2026'));
  assert.ok(store.has('gdd-admin-session'));

  // Minor bump: 0.4.4 -> 0.5.0 flushes snapshot caches while preserving admin session
  const flushedOnMinor = invalidateClientCachesOnMinorOrMajorChange('0.5.0');
  assert.equal(flushedOnMinor, true);
  assert.equal(store.get(CACHE_VERSION_STORAGE_KEY), '0.5');
  assert.equal(store.has('gdd-snapshot-site-content'), false);
  assert.equal(store.has('gdd-snapshot-map-2026'), false);
  assert.ok(store.has('gdd-admin-session'));

  // Re-seed and test major bump: 0.5.0 -> 1.0.0
  store.set('gdd-snapshot-site-content', '{"cachedAt":2,"data":{}}');
  const flushedOnMajor = invalidateClientCachesOnMinorOrMajorChange('1.0.0');
  assert.equal(flushedOnMajor, true);
  assert.equal(store.get(CACHE_VERSION_STORAGE_KEY), '1.0');
  assert.equal(store.has('gdd-snapshot-site-content'), false);
  assert.ok(store.has('gdd-admin-session'));
});

test('firebase.json enforces HTML no-cache and zero-max-age revalidation for logos, images, and documents', () => {
  const firebaseConfig = JSON.parse(
    fs.readFileSync(path.resolve('firebase.json'), 'utf8')
  ) as {
    hosting: { headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }> };
  };
  const bySource = new Map(firebaseConfig.hosting.headers.map((h) => [h.source, h.headers]));

  assert.deepEqual(bySource.get('**/*.html'), [
    { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
  ]);
  assert.deepEqual(bySource.get('/assets/**'), [
    { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
  ]);
  assert.deepEqual(bySource.get('/assets/logos/**'), [
    { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
  ]);
  assert.deepEqual(bySource.get('/images/**'), [
    { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
  ]);
  assert.deepEqual(bySource.get('/documents/**'), [
    { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
  ]);
});
