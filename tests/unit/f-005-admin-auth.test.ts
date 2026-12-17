import assert from 'node:assert/strict';
import test, { afterEach, beforeEach } from 'node:test';
import { getAdminSession, signInAdmin, signOutAdmin } from '../../src/services/adminAuth.ts';

const memorySession = new Map<string, string>();

Object.defineProperty(globalThis, 'sessionStorage', {
  value: {
    getItem: (key: string) => memorySession.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memorySession.set(key, String(value));
    },
    removeItem: (key: string) => {
      memorySession.delete(key);
    },
    clear: () => {
      memorySession.clear();
    },
  },
  configurable: true,
});

beforeEach(() => {
  memorySession.clear();
});

afterEach(() => {
  memorySession.clear();
});

test('signInAdmin rejects when Firebase env is unset (no prototype passcode fallback)', async () => {
  const res = await signInAdmin('admin@example.com', 'gooddeed2026');
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.match(res.error, /Firebase Authentication/i);
  }
  assert.equal(getAdminSession(), null);
});

test('getAdminSession clears legacy prototype-mode sessions', () => {
  memorySession.set(
    'gdd-admin-session-v1',
    JSON.stringify({
      email: 'admin@example.com',
      role: 'admin',
      mode: 'prototype',
      expiresAt: Date.now() + 60_000,
    })
  );
  assert.equal(getAdminSession(), null);
  assert.equal(memorySession.get('gdd-admin-session-v1'), undefined);
});

test('signOutAdmin clears the session', () => {
  memorySession.set(
    'gdd-admin-session-v1',
    JSON.stringify({
      email: 'admin@example.com',
      role: 'admin',
      mode: 'firebase',
      expiresAt: Date.now() + 60_000,
    })
  );
  signOutAdmin();
  assert.equal(getAdminSession(), null);
});

test('signInAdmin succeeds in-memory when sessionStorage.setItem throws SecurityError', async () => {
  const origSetItem = globalThis.sessionStorage.setItem;
  globalThis.sessionStorage.setItem = () => {
    throw new Error('SecurityError: storage blocked');
  };

  try {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({ email: 'admin@example.com', admin: true, exp: Math.floor(Date.now() / 1000) + 3600 })
    ).toString('base64url');
    const fakeJwt = `${header}.${payload}.sig`;

    const res = await signInAdmin('admin@example.com', 'secret123', {
      env: { VITE_FIREBASE_PROJECT_ID: 'good-deed-day-au', VITE_FIREBASE_API_KEY: 'test-key' },
      fetchFn: async () =>
        new Response(JSON.stringify({ idToken: fakeJwt, email: 'admin@example.com', expiresIn: '3600' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
    });

    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.session.email, 'admin@example.com');
      assert.equal(res.session.role, 'admin');
    }
  } finally {
    globalThis.sessionStorage.setItem = origSetItem;
  }
});
