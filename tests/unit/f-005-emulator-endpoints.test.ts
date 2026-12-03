import assert from 'node:assert/strict';
import test from 'node:test';
import { getAuthSignInUrl } from '../../src/services/adminAuth.ts';
import {
  firestoreDocUrl,
  firestoreRunQueryUrl,
  getFirebaseConfig,
} from '../../src/services/firebaseSnapshotAdapter.ts';
import { getStorageBaseUrl } from '../../src/services/mediaUpload.ts';

test('Firebase services default to production Google APIs when emulator hosts are unset', () => {
  const cfg = getFirebaseConfig({
    VITE_FIREBASE_PROJECT_ID: 'good-deed-day-au',
    VITE_FIREBASE_API_KEY: 'test-key',
  });
  assert.ok(cfg);
  assert.equal(cfg.firestoreEmulatorHost, undefined);
  assert.equal(
    firestoreDocUrl(cfg, 'publicSnapshots/site-content'),
    'https://firestore.googleapis.com/v1/projects/good-deed-day-au/databases/(default)/documents/publicSnapshots/site-content?key=test-key'
  );
  assert.equal(
    firestoreRunQueryUrl(cfg),
    'https://firestore.googleapis.com/v1/projects/good-deed-day-au/databases/(default)/documents:runQuery?key=test-key'
  );
  assert.equal(
    getAuthSignInUrl('test-key', {}),
    'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=test-key'
  );
  assert.equal(getStorageBaseUrl({}), 'https://firebasestorage.googleapis.com');
});

test('Firebase services route to local emulator hosts when VITE_FIREBASE_*_EMULATOR_HOST is set', () => {
  const cfg = getFirebaseConfig({
    VITE_FIREBASE_PROJECT_ID: 'good-deed-day-au',
    VITE_FIREBASE_API_KEY: 'test-key',
    VITE_FIREBASE_FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080',
  });
  assert.ok(cfg);
  assert.equal(cfg.firestoreEmulatorHost, '127.0.0.1:8080');
  assert.equal(
    firestoreDocUrl(cfg, 'publicSnapshots/site-content'),
    'http://127.0.0.1:8080/v1/projects/good-deed-day-au/databases/(default)/documents/publicSnapshots/site-content?key=test-key'
  );
  assert.equal(
    firestoreRunQueryUrl(cfg),
    'http://127.0.0.1:8080/v1/projects/good-deed-day-au/databases/(default)/documents:runQuery?key=test-key'
  );
  assert.equal(
    getAuthSignInUrl('test-key', { VITE_FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099' }),
    'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=test-key'
  );
  assert.equal(
    getStorageBaseUrl({ VITE_FIREBASE_STORAGE_EMULATOR_HOST: '127.0.0.1:9199' }),
    'http://127.0.0.1:9199'
  );
});
