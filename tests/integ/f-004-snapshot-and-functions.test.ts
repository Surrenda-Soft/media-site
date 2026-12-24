import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test, { beforeEach } from 'node:test';
import {
  buildSnapshotFields,
  cloneCategoriesByLocality,
  decrementLocalityCategory,
  incrementLocalityCategory,
} from '../../functions/mapSnapshotHelpers.js';
import { containsProfanity as functionsContainsProfanity } from '../../functions/profanityFilter.js';
import { loadStoreState, submitGoodDeedToStore } from '../../src/services/campaignRepository.ts';
import {
  createGoodDeedDocument,
  deleteGoodDeedInFirestore,
  fetchAdminGoodDeeds,
  fetchSiteContentSnapshot,
  publishSiteContentSnapshot,
  updateGoodDeedModerationInFirestore,
  type FirestoreValue,
} from '../../src/services/firebaseSnapshotAdapter.ts';
import { containsProfanity as clientContainsProfanity } from '../../src/services/profanityFilter.ts';

const memoryStorage = new Map<string, string>();

Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (key: string) => memoryStorage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memoryStorage.set(key, String(value));
    },
    removeItem: (key: string) => {
      memoryStorage.delete(key);
    },
    clear: () => {
      memoryStorage.clear();
    },
  },
  configurable: true,
});

beforeEach(() => {
  memoryStorage.clear();
});

test('Full Deed & Admin CMS REST lifecycle round-trip with automatic cache invalidation', async () => {
  const config = { projectId: 'good-deed-day-au', apiKey: 'test-api-key' };
  const adminToken = 'test-admin-jwt';
  const goodDeedsDb = new Map<string, { name: string; fields: Record<string, FirestoreValue> }>();
  let siteContentDoc: { name: string; fields: Record<string, FirestoreValue> } | null = null;
  let seq = 1;

  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
    const method = init?.method ?? 'GET';

    if (url.pathname.endsWith('/documents/goodDeeds') && method === 'POST') {
      const payload = JSON.parse(String(init?.body ?? '{}')) as { fields: Record<string, FirestoreValue> };
      const id = `deed-${seq++}`;
      const name = `projects/good-deed-day-au/databases/(default)/documents/goodDeeds/${id}`;
      const doc = { name, fields: payload.fields };
      goodDeedsDb.set(id, doc);
      return new Response(JSON.stringify(doc), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }

    if (url.pathname.endsWith('/documents:runQuery') && method === 'POST') {
      const rows = Array.from(goodDeedsDb.values()).map((document) => ({ document }));
      return new Response(JSON.stringify(rows), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }

    const deedMatch = url.pathname.match(/\/documents\/goodDeeds\/([^/]+)$/);
    if (deedMatch) {
      const id = decodeURIComponent(deedMatch[1]);
      if (method === 'PATCH') {
        const existing = goodDeedsDb.get(id);
        if (!existing) return new Response('{}', { status: 404 });
        const payload = JSON.parse(String(init?.body ?? '{}')) as { fields: Record<string, FirestoreValue> };
        existing.fields = { ...existing.fields, ...payload.fields };
        return new Response(JSON.stringify(existing), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (method === 'DELETE') {
        goodDeedsDb.delete(id);
        return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
    }

    if (url.pathname.endsWith('/documents/publicSnapshots/site-content')) {
      if (method === 'PATCH') {
        const payload = JSON.parse(String(init?.body ?? '{}')) as { fields: Record<string, FirestoreValue> };
        siteContentDoc = {
          name: 'projects/good-deed-day-au/databases/(default)/documents/publicSnapshots/site-content',
          fields: payload.fields,
        };
        return new Response(JSON.stringify(siteContentDoc), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (method === 'GET') {
        if (!siteContentDoc) return new Response('{}', { status: 404 });
        return new Response(JSON.stringify(siteContentDoc), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    return new Response('{}', { status: 404 });
  }) as typeof fetch;

  try {
    // 1. Submit good deed locally -> create in Firestore -> verify admin fetch -> moderate -> delete
    const store = loadStoreState();
    const res = await submitGoodDeedToStore(store, {
      locationInput: 'Bondi Beach 2026',
      category: 'Kindness',
      description: 'Helped carry groceries',
    });
    assert.equal(res.ok, true);
    if (!res.ok) return;

    await createGoodDeedDocument(config, {
      campaignYear: res.submission.campaignYear,
      createdAt: res.submission.createdAt,
      postcode: res.submission.postcode,
      localityId: res.submission.localityId,
      state: res.submission.state,
      category: res.submission.category,
      description: res.submission.description,
      status: res.submission.status,
      moderationStatus: res.submission.moderationStatus,
    });

    let deeds = await fetchAdminGoodDeeds(config, adminToken);
    assert.equal(deeds.length, 1);
    assert.equal(deeds[0].moderationStatus, 'approved');

    await updateGoodDeedModerationInFirestore(config, adminToken, deeds[0].id, 'hidden');
    deeds = await fetchAdminGoodDeeds(config, adminToken);
    assert.equal(deeds[0].moderationStatus, 'hidden');

    await deleteGoodDeedInFirestore(config, adminToken, deeds[0].id);
    deeds = await fetchAdminGoodDeeds(config, adminToken);
    assert.equal(deeds.length, 0);

    // 2. Publish initial site-content snapshot -> fetch & cache -> publish updated -> verify cache auto-cleared
    await publishSiteContentSnapshot(config, adminToken, {
      settings: { showUnderConstructionBanner: true },
      statements: [],
      organisations: [],
      mediaReleases: [],
      mediaCoverage: [],
      resources: [],
      updatedAt: '2026-12-03T01:00:00.000Z',
    });

    const firstRead = await fetchSiteContentSnapshot(config);
    assert.equal(firstRead?.settings.showUnderConstructionBanner, true);
    assert.equal(firstRead?.organisations.length, 0);

    await publishSiteContentSnapshot(config, adminToken, {
      settings: { showUnderConstructionBanner: false },
      statements: [],
      organisations: [
        {
          id: 'org-1',
          name: 'SurrendaSoft',
          category: 'Software Technology Company',
          status: 'published',
          displayOrder: 1,
        },
      ],
      mediaReleases: [],
      mediaCoverage: [],
      resources: [],
      updatedAt: '2026-12-03T02:00:00.000Z',
    });

    const secondRead = await fetchSiteContentSnapshot(config);
    assert.equal(secondRead?.settings.showUnderConstructionBanner, false);
    assert.equal(secondRead?.organisations.length, 1);
    assert.equal(secondRead?.organisations[0].name, 'SurrendaSoft');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Frontend and Cloud Functions profanity filters stay in exact parity', () => {
  const samples: Array<[string, boolean]> = [
    ['What the fuck', true],
    ['I will bomb the building', true],
    ['send nudes', true],
    ['nazi scum', true],
    ['go back to where you came from', true],
    ['go kill yourself', true],
    ['Dickson ACT 2602', false],
    ['Cockatoo VIC 3781', false],
    ['In remembrance of the Bondi tragedy, we stand for peace and unity', false],
    ['Helped a neighbour with groceries', false],
  ];

  for (const [text, expected] of samples) {
    assert.equal(clientContainsProfanity(text), expected, `Client mismatch for: ${text}`);
    assert.equal(functionsContainsProfanity(text), expected, `Functions mismatch for: ${text}`);
  }
});

test('scripts/detect-deploy-targets.mjs CLI maps stdin paths accurately', () => {
  const mixed = spawnSync(process.execPath, ['scripts/detect-deploy-targets.mjs', '--stdin'], {
    input: 'src/App.tsx\nfunctions/index.js\nfirestore.rules\n',
    encoding: 'utf8',
  });
  assert.equal(mixed.status, 0);
  assert.equal(mixed.stdout.trim(), 'firestore:rules,functions,hosting');

  const docsOnly = spawnSync(process.execPath, ['scripts/detect-deploy-targets.mjs', '--stdin'], {
    input: 'docs/plans/20261203-1632-selective-firebase-deploy-ci.md\ntests/integ/x.test.ts\n',
    encoding: 'utf8',
  });
  assert.equal(docsOnly.status, 0);
  assert.equal(docsOnly.stdout.trim(), '');
});

test('mapSnapshotHelpers maintain categoriesByLocality across create, >25 rollover, hide, and delete', () => {
  const countsByLocality: Record<string, number> = {};
  const stateBreakdown: Record<string, number> = {};
  const categoryBreakdown: Record<string, number> = {};
  let categoriesByLocality = cloneCategoriesByLocality(undefined);
  let recentDeeds: Array<Record<string, unknown>> = [];

  const applyCreate = (id: string, localityId: string, state: string, category: string) => {
    countsByLocality[localityId] = (countsByLocality[localityId] ?? 0) + 1;
    stateBreakdown[state] = (stateBreakdown[state] ?? 0) + 1;
    categoryBreakdown[category] = (categoryBreakdown[category] ?? 0) + 1;
    incrementLocalityCategory(categoriesByLocality, localityId, category);
    recentDeeds = [{ id, localityId, state, category }, ...recentDeeds].slice(0, 25);
  };

  // Seed oldest locality (Fremantle WA 6160)
  applyCreate('deed-0', 'wa-6160-fremantle', 'WA', 'Kindness');
  // Add multi-category & duplicate-category deeds at Bondi
  applyCreate('deed-1', 'nsw-2026-bondi', 'NSW', 'Generosity');
  applyCreate('deed-2', 'nsw-2026-bondi', 'NSW', 'Generosity');
  applyCreate('deed-3', 'nsw-2026-bondi', 'NSW', 'Compassion');
  // Push >25 newer deeds so Fremantle leaves recentDeeds
  for (let i = 4; i <= 28; i += 1) {
    applyCreate(`deed-${i}`, 'vic-3000-melbourne', 'VIC', 'Helping someone');
  }

  assert.equal(recentDeeds.length, 25);
  assert.equal(
    recentDeeds.some((d) => d.localityId === 'wa-6160-fremantle'),
    false,
    'Oldest locality should have rolled out of recentDeeds'
  );

  let snap = buildSnapshotFields(
    {},
    countsByLocality,
    stateBreakdown,
    categoryBreakdown,
    recentDeeds,
    2026,
    categoriesByLocality
  );
  assert.deepEqual(snap.categoriesByLocality['wa-6160-fremantle'], { Kindness: 1 });
  assert.deepEqual(snap.categoriesByLocality['nsw-2026-bondi'], { Generosity: 2, Compassion: 1 });
  assert.equal(snap.totalDeeds, 29);

  // Hide one duplicate Generosity deed at Bondi -> decrements to 1
  categoriesByLocality = cloneCategoriesByLocality(snap.categoriesByLocality);
  decrementLocalityCategory(categoriesByLocality, 'nsw-2026-bondi', 'Generosity');
  assert.deepEqual(categoriesByLocality['nsw-2026-bondi'], { Generosity: 1, Compassion: 1 });

  // Delete remaining Fremantle deed -> removes category and empty locality key
  decrementLocalityCategory(categoriesByLocality, 'wa-6160-fremantle', 'Kindness');
  assert.equal('wa-6160-fremantle' in categoriesByLocality, false);

  // Ensure cloning strips zero/invalid entries
  const sanitized = cloneCategoriesByLocality({
    'wa-6160-fremantle': { Kindness: 0, Compassion: -2 },
    'nsw-2026-bondi': { Generosity: 1, Kindness: Number.NaN },
  });
  assert.deepEqual(sanitized, { 'nsw-2026-bondi': { Generosity: 1 } });

  snap = buildSnapshotFields(
    snap,
    countsByLocality,
    stateBreakdown,
    categoryBreakdown,
    recentDeeds,
    2026,
    sanitized
  );
  assert.deepEqual(snap.categoriesByLocality, { 'nsw-2026-bondi': { Generosity: 1 } });
});
