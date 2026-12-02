import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';
import {
  decodeFirestoreDocument,
  encodeFirestoreValue,
  getCachedSnapshot,
  getFirebaseConfig,
  mapSnapshotToDashboard,
  setCachedSnapshot,
  type FirestoreValue,
  type MapSnapshotDocument,
} from '../src/services/firebaseSnapshotAdapter.ts';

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
  assert.equal(stats.communitiesIlluminated, 2);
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

test('client TTL cache returns fresh data and expires after TTL', () => {
  const key = 'test-snapshot-key';
  setCachedSnapshot(key, { totalDeeds: 10 }, 1000);

  assert.deepEqual(getCachedSnapshot<{ totalDeeds: number }>(key, 5000, 3000), { totalDeeds: 10 });
  assert.equal(getCachedSnapshot<{ totalDeeds: number }>(key, 5000, 7000), null);
});
