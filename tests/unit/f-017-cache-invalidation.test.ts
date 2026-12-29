import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { writeVersionManifest } from '../../scripts/generate-route-meta.mjs';
import {
  APP_VERSION_STORAGE_KEY,
  CACHE_VERSION_STORAGE_KEY,
  checkForAppUpdateAndReload,
  getMajorMinorVersion,
  invalidateClientCachesOnMinorOrMajorChange,
  invalidateClientCachesOnVersionChange,
  RELOAD_GUARD_STORAGE_KEY,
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

  const wildcardIdx = firebaseConfig.hosting.headers.findIndex((h) => h.source === '**');
  const assetsIdx = firebaseConfig.hosting.headers.findIndex((h) => h.source === '/assets/**');
  assert.ok(wildcardIdx !== -1, 'Expected top-level ** header rule in firebase.json');
  assert.ok(wildcardIdx < assetsIdx, 'Expected ** header rule before /assets/** override');
  assert.deepEqual(bySource.get('**'), [
    { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
  ]);

  const stagingConfig = JSON.parse(
    fs.readFileSync(path.resolve('firebase.staging.json'), 'utf8')
  ) as {
    hosting: { headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }> };
  };
  const stagingWildcard = stagingConfig.hosting.headers.find((h) => h.source === '**');
  assert.ok(stagingWildcard);
  assert.deepEqual(
    stagingWildcard.headers.find((h) => h.key === 'Cache-Control'),
    { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }
  );
  const stagingImages = stagingConfig.hosting.headers.find((h) => h.source === '/images/**');
  assert.deepEqual(stagingImages?.headers, [
    { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
  ]);
});

function installMockSessionStorage(initial: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(initial));
  Object.defineProperty(globalThis, 'sessionStorage', {
    value: {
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

test('invalidateClientCachesOnVersionChange flushes on patch, minor, and major changes and skips unchanged', () => {
  const store = installMockStorage({
    [APP_VERSION_STORAGE_KEY]: '1.0.5',
    'gdd-snapshot-site-content': '{"cachedAt":1,"data":{}}',
    'gdd-snapshot-map-2026': '{"cachedAt":1,"data":{}}',
    'gdd-admin-session': '{"email":"admin@example.com"}',
  });

  // Same version: no flush
  assert.equal(invalidateClientCachesOnVersionChange('1.0.5'), false);
  assert.ok(store.has('gdd-snapshot-site-content'));
  assert.ok(store.has('gdd-snapshot-map-2026'));

  // Patch bump: flushes snapshots, preserves admin session
  assert.equal(invalidateClientCachesOnVersionChange('1.0.6'), true);
  assert.equal(store.get(APP_VERSION_STORAGE_KEY), '1.0.6');
  assert.equal(store.get(CACHE_VERSION_STORAGE_KEY), '1.0');
  assert.equal(store.has('gdd-snapshot-site-content'), false);
  assert.equal(store.has('gdd-snapshot-map-2026'), false);
  assert.ok(store.has('gdd-admin-session'));

  // Minor bump
  store.set('gdd-snapshot-map-2026', '{"cachedAt":2,"data":{}}');
  assert.equal(invalidateClientCachesOnVersionChange('1.1.0'), true);
  assert.equal(store.get(APP_VERSION_STORAGE_KEY), '1.1.0');
  assert.equal(store.get(CACHE_VERSION_STORAGE_KEY), '1.1');
  assert.equal(store.has('gdd-snapshot-map-2026'), false);

  // Major bump
  store.set('gdd-snapshot-site-content', '{"cachedAt":3,"data":{}}');
  assert.equal(invalidateClientCachesOnVersionChange('2.0.0'), true);
  assert.equal(store.get(APP_VERSION_STORAGE_KEY), '2.0.0');
  assert.equal(store.get(CACHE_VERSION_STORAGE_KEY), '2.0');
  assert.equal(store.has('gdd-snapshot-site-content'), false);
  assert.ok(store.has('gdd-admin-session'));
});

test('checkForAppUpdateAndReload reloads once for a newer version, guards loops, and no-ops safely', async () => {
  const local = installMockStorage({
    'gdd-snapshot-map-2026': '{"cachedAt":1,"data":{}}',
    'gdd-admin-session': '{"email":"admin@example.com"}',
  });
  const session = installMockSessionStorage();
  let reloads = 0;

  // 404 response -> clean no-op
  assert.equal(
    await checkForAppUpdateAndReload('1.0.5', {
      fetchImpl: (async () => new Response('Not found', { status: 404 })) as typeof fetch,
      reload: () => {
        reloads += 1;
      },
      now: 1,
    }),
    false
  );

  // HTML fallback response -> clean no-op
  assert.equal(
    await checkForAppUpdateAndReload('1.0.5', {
      fetchImpl: (async () =>
        new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } })) as typeof fetch,
      reload: () => {
        reloads += 1;
      },
      now: 2,
    }),
    false
  );

  // Matching version -> clears guard and no-ops
  session.set(RELOAD_GUARD_STORAGE_KEY, '1.0.5');
  assert.equal(
    await checkForAppUpdateAndReload('1.0.5', {
      fetchImpl: (async () =>
        new Response(JSON.stringify({ version: '1.0.5' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })) as typeof fetch,
      reload: () => {
        reloads += 1;
      },
      now: 3,
    }),
    false
  );
  assert.equal(session.has(RELOAD_GUARD_STORAGE_KEY), false);

  // Newer version -> flushes caches and reloads once
  const reloaded = await checkForAppUpdateAndReload('1.0.5', {
    fetchImpl: (async () =>
      new Response(JSON.stringify({ version: '1.1.0' }), {
        status: 200,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      })) as typeof fetch,
    reload: () => {
      reloads += 1;
    },
    now: 4,
  });
  assert.equal(reloaded, true);
  assert.equal(reloads, 1);
  assert.equal(local.has('gdd-snapshot-map-2026'), false);
  assert.ok(local.has('gdd-admin-session'));
  assert.equal(session.get(RELOAD_GUARD_STORAGE_KEY), '1.1.0');

  // Second check in same session for same remote version -> loop guard blocks reload
  const secondAttempt = await checkForAppUpdateAndReload('1.0.5', {
    fetchImpl: (async () =>
      new Response(JSON.stringify({ version: '1.1.0' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch,
    reload: () => {
      reloads += 1;
    },
    now: 5,
  });
  assert.equal(secondAttempt, false);
  assert.equal(reloads, 1);
});

test('writeVersionManifest emits valid version.json', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gdd-ver-'));
  try {
    writeVersionManifest(tmpDir, '1.1.0', '2026-12-29T00:00:00.000Z');
    const written = JSON.parse(fs.readFileSync(path.join(tmpDir, 'version.json'), 'utf8'));
    assert.deepEqual(written, { version: '1.1.0', publishedAt: '2026-12-29T00:00:00.000Z' });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
