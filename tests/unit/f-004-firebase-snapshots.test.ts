import assert from 'node:assert/strict';
import test, { afterEach, beforeEach } from 'node:test';
import {
  clearCachedSnapshot,
  decodeFirestoreDocument,
  encodeFirestoreValue,
  fetchAdminDraftsSnapshot,
  fetchAdminEnquiries,
  fetchAdminGoodDeeds,
  getCachedSnapshot,
  getFirebaseConfig,
  mapSnapshotToDashboard,
  resolveLocalityDeedTypes,
  saveAdminDraftsSnapshot,
  setCachedSnapshot,
  updateGoodDeedModerationInFirestore,
  type FirestoreValue,
  type MapSnapshotDocument,
  type SiteContentSnapshotDocument,
} from '../../src/services/firebaseSnapshotAdapter.ts';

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

const originalFetch = globalThis.fetch;

beforeEach(() => {
  memoryStorage.clear();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('getFirebaseConfig returns null when env vars are unset and config when set', () => {
  assert.equal(getFirebaseConfig({}), null);
  assert.equal(getFirebaseConfig({ VITE_FIREBASE_PROJECT_ID: 'good-deed-day' }), null);
  assert.deepEqual(
    getFirebaseConfig({ VITE_FIREBASE_PROJECT_ID: 'good-deed-day', VITE_FIREBASE_API_KEY: 'test-key' }),
    { projectId: 'good-deed-day', apiKey: 'test-key' }
  );
});

test('mapSnapshotToDashboard joins countsByLocality with static AUSTRALIAN_LOCATIONS', () => {
  const snapshot: MapSnapshotDocument = {
    campaignYear: 2026,
    totalDeeds: 65,
    communitiesIlluminated: 3,
    statesParticipating: 2,
    stateBreakdown: { NSW: 50, TAS: 15 },
    countsByLocality: {
      'nsw-2026-bondi': 50,
      'tas-7000-hobart': 15,
      'unknown-locality': 99,
      'vic-3000-melbourne': 0,
    },
    updatedAt: '2026-12-14T00:00:00.000Z',
  };

  const { aggregates, stats } = mapSnapshotToDashboard(snapshot);
  assert.equal(aggregates.length, 2);
  assert.equal(aggregates[0].suburb, 'Bondi Beach');
  assert.equal(aggregates[0].count, 50);
  assert.equal(aggregates[1].suburb, 'Hobart');
  assert.equal(aggregates[1].count, 15);
  assert.equal(stats.totalDeeds, 65);
  assert.equal(stats.communitiesIlluminated, 3);
  assert.equal(stats.statesParticipating, 2);
  assert.equal(stats.stateBreakdown.NSW, 50);
  assert.equal(stats.stateBreakdown.TAS, 15);
});

test('encodeFirestoreValue and decodeFirestoreDocument round-trip nested values', () => {
  const input = {
    campaignYear: 2026,
    launchIsProvisional: true,
    note: 'Be the Light',
    tags: ['NSW', 'TAS'],
    countsByLocality: { 'nsw-2026-bondi': 48 },
  };
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(input)) {
    fields[k] = encodeFirestoreValue(v);
  }
  const decoded = decodeFirestoreDocument<typeof input>({ fields });
  assert.deepEqual(decoded, input);
});

test('client TTL cache returns fresh data, expires after TTL, and clears via clearCachedSnapshot', () => {
  const key = 'test-snapshot-key';
  setCachedSnapshot(key, { totalDeeds: 10 }, 1000);

  assert.deepEqual(getCachedSnapshot<{ totalDeeds: number }>(key, 5000, 3000), { totalDeeds: 10 });
  assert.equal(getCachedSnapshot<{ totalDeeds: number }>(key, 5000, 7000), null);

  setCachedSnapshot(key, { totalDeeds: 12 }, 8000);
  clearCachedSnapshot(key);
  assert.equal(getCachedSnapshot<{ totalDeeds: number }>(key, 5000, 8100), null);
});

test('decodeFirestoreDocument preserves recentDeeds and categoryBreakdown in MapSnapshotDocument', () => {
  const raw: MapSnapshotDocument = {
    campaignYear: 2026,
    totalDeeds: 1,
    communitiesIlluminated: 1,
    statesParticipating: 1,
    stateBreakdown: { NSW: 1 },
    categoryBreakdown: { Kindness: 1 },
    countsByLocality: { 'nsw-2026-bondi': 1 },
    recentDeeds: [
      {
        id: 'gd-1',
        localityId: 'nsw-2026-bondi',
        suburb: 'Bondi Beach',
        state: 'NSW',
        postcode: '2026',
        category: 'Kindness',
        createdAt: '2026-12-03T00:00:00.000Z',
      },
    ],
    updatedAt: '2026-12-03T00:00:00.000Z',
  };
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(raw)) {
    fields[k] = encodeFirestoreValue(v);
  }
  const decoded = decodeFirestoreDocument<MapSnapshotDocument>({ fields });
  assert.equal(decoded.recentDeeds?.[0]?.category, 'Kindness');
  assert.equal(decoded.categoryBreakdown?.Kindness, 1);
});

test('fetchAdminGoodDeeds, updateGoodDeedModerationInFirestore, and fetchAdminEnquiries send Bearer token and decode docs', async () => {
  const calls: Array<{ url: string; method: string; auth?: string; body?: string }> = [];
  const cfg = { projectId: 'good-deed-day-au', apiKey: 'test-key' };

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = (init?.headers ?? {}) as Record<string, string>;
    calls.push({
      url,
      method: init?.method ?? 'GET',
      auth: headers.Authorization,
      body: typeof init?.body === 'string' ? init.body : undefined,
    });

    if (url.includes(':runQuery') && init?.body?.toString().includes('"goodDeeds"')) {
      return new Response(
        JSON.stringify([
          {
            document: {
              name: 'projects/good-deed-day-au/databases/(default)/documents/goodDeeds/gd-1',
              fields: {
                campaignYear: { integerValue: '2026' },
                createdAt: { stringValue: '2026-12-03T00:00:00.000Z' },
                postcode: { stringValue: '2026' },
                localityId: { stringValue: 'nsw-2026-bondi' },
                state: { stringValue: 'NSW' },
                category: { stringValue: 'Kindness' },
                status: { stringValue: 'recorded' },
                moderationStatus: { stringValue: 'pending' },
              },
            },
          },
        ]),
        { status: 200 }
      );
    }

    if (url.includes(':runQuery') && init?.body?.toString().includes('"contactEnquiries"')) {
      return new Response(
        JSON.stringify([
          {
            document: {
              name: 'projects/good-deed-day-au/databases/(default)/documents/contactEnquiries/enq-1',
              fields: {
                createdAt: { stringValue: '2026-12-03T00:00:00.000Z' },
                fullName: { stringValue: 'Alex Citizen' },
                email: { stringValue: 'alex@example.org.au' },
                category: { stringValue: 'Media enquiry' },
                message: { stringValue: 'Hello' },
                consentAccepted: { booleanValue: true },
              },
            },
          },
        ]),
        { status: 200 }
      );
    }

    return new Response(JSON.stringify({}), { status: 200 });
  }) as typeof fetch;

  const deeds = await fetchAdminGoodDeeds(cfg, 'admin-jwt');
  assert.equal(deeds.length, 1);
  assert.equal(deeds[0].id, 'gd-1');
  assert.equal(deeds[0].suburb, 'Bondi Beach');
  assert.equal(calls[0].auth, 'Bearer admin-jwt');

  await updateGoodDeedModerationInFirestore(cfg, 'admin-jwt', 'gd-1', 'approved');
  assert.equal(calls[1].method, 'PATCH');
  assert.ok(calls[1].url.includes('goodDeeds/gd-1'));
  assert.ok(calls[1].url.includes('updateMask.fieldPaths=moderationStatus'));
  assert.equal(calls[1].auth, 'Bearer admin-jwt');

  const enquiries = await fetchAdminEnquiries(cfg, 'admin-jwt');
  assert.equal(enquiries.length, 1);
  assert.equal(enquiries[0].id, 'enq-1');
  assert.equal(enquiries[0].fullName, 'Alex Citizen');
  assert.equal(calls[2].auth, 'Bearer admin-jwt');
});

test('fetchAdminDraftsSnapshot and saveAdminDraftsSnapshot read/patch campaignSettings/admin-drafts with Bearer token', async () => {
  const calls: Array<{ url: string; method: string; auth?: string; body?: string }> = [];
  const cfg = { projectId: 'good-deed-day-au', apiKey: 'test-key' };

  const draftSnapshot: SiteContentSnapshotDocument = {
    settings: { campaignYear: 2026, showUnderConstructionBanner: false },
    statements: [
      {
        id: 'stmt-1',
        fullName: 'Dr Jane Smith',
        position: 'Director',
        organisation: 'Unity AU',
        statement: 'Draft statement.',
        displayOrder: 1,
        status: 'draft',
      },
    ],
    organisations: [],
    mediaReleases: [],
    mediaCoverage: [],
    resources: [],
    updatedAt: '2026-12-04T00:00:00.000Z',
  };

  let savedFields: Record<string, FirestoreValue> | undefined;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = (init?.headers ?? {}) as Record<string, string>;
    const method = init?.method ?? 'GET';
    const body = typeof init?.body === 'string' ? init.body : undefined;
    calls.push({ url, method, auth: headers.Authorization, body });

    if (url.includes('campaignSettings/admin-drafts') && method === 'GET' && !savedFields) {
      return new Response(JSON.stringify({ error: { code: 404 } }), { status: 404 });
    }

    if (url.includes('campaignSettings/admin-drafts') && method === 'PATCH') {
      const parsed = JSON.parse(body ?? '{}') as { fields?: Record<string, FirestoreValue> };
      savedFields = parsed.fields;
      return new Response(JSON.stringify({ fields: savedFields }), { status: 200 });
    }

    if (url.includes('campaignSettings/admin-drafts') && method === 'GET' && savedFields) {
      return new Response(JSON.stringify({ fields: savedFields }), { status: 200 });
    }

    return new Response(JSON.stringify({}), { status: 500 });
  }) as typeof fetch;

  const missing = await fetchAdminDraftsSnapshot(cfg, 'admin-jwt');
  assert.equal(missing, null);
  assert.equal(calls[0].auth, 'Bearer admin-jwt');

  await saveAdminDraftsSnapshot(cfg, 'admin-jwt', draftSnapshot);
  assert.equal(calls[1].method, 'PATCH');
  assert.ok(calls[1].url.includes('campaignSettings/admin-drafts'));
  assert.equal(calls[1].auth, 'Bearer admin-jwt');

  const fetched = await fetchAdminDraftsSnapshot(cfg, 'admin-jwt');
  assert.ok(fetched);
  assert.equal(fetched.statements.length, 1);
  assert.equal(fetched.statements[0].status, 'draft');
  assert.equal(fetched.settings.showUnderConstructionBanner, false);
});

test('mapSnapshotToDashboard preserves authoritative snapshot totals before full locations load', () => {
  const snapshot: MapSnapshotDocument = {
    campaignYear: 2026,
    totalDeeds: 135,
    communitiesIlluminated: 87,
    statesParticipating: 8,
    stateBreakdown: {
      NSW: 60,
      VIC: 25,
      QLD: 15,
      WA: 10,
      SA: 8,
      TAS: 7,
      ACT: 5,
      NT: 5,
    },
    countsByLocality: {
      'nsw-2026-bondi': 50,
      'tas-7000-hobart': 4,
      'qld-4810-unloaded-town': 15,
      'nt-0801-unloaded-outback': 5,
    },
    updatedAt: '2026-12-22T00:00:00.000Z',
  };

  const { aggregates, stats } = mapSnapshotToDashboard(snapshot);
  assert.equal(aggregates.length, 2);
  assert.equal(stats.totalDeeds, 135);
  assert.equal(stats.communitiesIlluminated, 87);
  assert.equal(stats.statesParticipating, 8);
  assert.equal(stats.stateBreakdown.NSW, 60);
  assert.equal(stats.stateBreakdown.QLD, 15);
  assert.equal(stats.stateBreakdown.NT, 5);
});

test('loadFullAustralianLocations retries transient fetch failures and registers locations', async () => {
  const { loadFullAustralianLocations, getLocationById, getAllLoadedLocations } = await import(
    '../../src/data/australianLocations.ts'
  );
  let attempts = 0;
  globalThis.fetch = (async () => {
    attempts += 1;
    if (attempts === 1) {
      return new Response('Service Unavailable', { status: 503 });
    }
    return new Response(
      JSON.stringify([['qld-4810-unloaded-town', 'Unloaded Town', '4810', 'QLD', -19.25, 146.81]]),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  const count = await loadFullAustralianLocations({ maxAttempts: 3, retryDelayMs: 0 });
  assert.equal(attempts, 2);
  assert.ok(count > 82);
  assert.equal(count, getAllLoadedLocations().length);
  assert.equal(getLocationById('qld-4810-unloaded-town')?.suburb, 'Unloaded Town');
});

test('decodeFirestoreDocument round-trips categoriesByLocality and mapSnapshotToDashboard attaches sanitized categories', () => {
  const raw: MapSnapshotDocument = {
    campaignYear: 2026,
    totalDeeds: 135,
    communitiesIlluminated: 87,
    statesParticipating: 8,
    stateBreakdown: { WA: 1, NSW: 50 },
    countsByLocality: {
      'wa-6160-fremantle': 1,
      'nsw-2026-bondi': 5,
    },
    categoriesByLocality: {
      'wa-6160-fremantle': { Kindness: 1, Compassion: 0 },
      'nsw-2026-bondi': { Generosity: 3, Kindness: 2, 'Helping someone': -1 as number },
    },
    recentDeeds: [],
    updatedAt: '2026-12-24T00:00:00.000Z',
  };

  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(raw)) {
    fields[k] = encodeFirestoreValue(v);
  }
  const decoded = decodeFirestoreDocument<MapSnapshotDocument>({ fields });
  assert.deepEqual(decoded.categoriesByLocality?.['wa-6160-fremantle'], { Kindness: 1, Compassion: 0 });
  assert.deepEqual(decoded.categoriesByLocality?.['nsw-2026-bondi'], {
    Generosity: 3,
    Kindness: 2,
    'Helping someone': -1,
  });

  const { aggregates, stats } = mapSnapshotToDashboard(decoded);
  const fremantle = aggregates.find((a) => a.localityId === 'wa-6160-fremantle');
  const bondi = aggregates.find((a) => a.localityId === 'nsw-2026-bondi');
  assert.ok(fremantle);
  assert.deepEqual(fremantle.categories, { Kindness: 1 });
  assert.ok(bondi);
  assert.deepEqual(bondi.categories, { Generosity: 3, Kindness: 2 });
  // Preserves authoritative snapshot totals
  assert.equal(stats.totalDeeds, 135);
  assert.equal(stats.communitiesIlluminated, 87);
  assert.equal(stats.statesParticipating, 8);
});

test('resolveLocalityDeedTypes uses categories sorted by count, falls back to recentDeeds, and deduplicates', () => {
  const { aggregates } = mapSnapshotToDashboard({
    campaignYear: 2026,
    totalDeeds: 6,
    communitiesIlluminated: 2,
    statesParticipating: 2,
    stateBreakdown: { WA: 1, NSW: 5 },
    countsByLocality: {
      'wa-6160-fremantle': 1,
      'nsw-2026-bondi': 5,
    },
    categoriesByLocality: {
      'wa-6160-fremantle': { Kindness: 1 },
      'nsw-2026-bondi': { 'Community service': 2, Kindness: 2, Generosity: 1 },
    },
    updatedAt: '2026-12-24T00:00:00.000Z',
  });

  const fremantle = aggregates.find((a) => a.localityId === 'wa-6160-fremantle') ?? null;
  const bondi = aggregates.find((a) => a.localityId === 'nsw-2026-bondi') ?? null;

  // Empty recentDeeds still resolves Fremantle deed type from categoriesByLocality
  assert.deepEqual(resolveLocalityDeedTypes(fremantle, []), ['Kindness']);

  // Tie-break by category name ascending after count descending
  assert.deepEqual(resolveLocalityDeedTypes(bondi, []), ['Community service', 'Kindness', 'Generosity']);

  // Deduplicates overlap and unions optimistic recentDeeds item
  assert.deepEqual(
    resolveLocalityDeedTypes(bondi, [
      {
        id: 'r1',
        localityId: 'nsw-2026-bondi',
        suburb: 'Bondi Beach',
        state: 'NSW',
        postcode: '2026',
        category: 'Kindness',
        createdAt: '2026-12-24T00:00:00.000Z',
      },
      {
        id: 'r2',
        localityId: 'nsw-2026-bondi',
        suburb: 'Bondi Beach',
        state: 'NSW',
        postcode: '2026',
        category: 'Forgiveness',
        createdAt: '2026-12-24T00:01:00.000Z',
      },
    ]),
    ['Community service', 'Kindness', 'Generosity', 'Forgiveness']
  );

  // Backwards compatibility when selected.categories is absent
  const legacyBondi = { ...bondi!, categories: undefined };
  assert.deepEqual(
    resolveLocalityDeedTypes(legacyBondi, [
      {
        id: 'r3',
        localityId: 'nsw-2026-bondi',
        suburb: 'Bondi Beach',
        state: 'NSW',
        postcode: '2026',
        category: 'Compassion',
        createdAt: '2026-12-24T00:02:00.000Z',
      },
    ]),
    ['Compassion']
  );

  assert.deepEqual(resolveLocalityDeedTypes(null, []), []);
});
