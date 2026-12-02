import { getFirebaseConfig } from './firebaseSnapshotAdapter.ts';

const SESSION_KEY = 'gdd-admin-session-v1';
export const PROTOTYPE_ADMIN_PASSCODE = 'gooddeed2026';

export interface AdminSession {
  email: string;
  role: 'admin' | 'editor';
  mode: 'firebase' | 'prototype';
  idToken?: string;
  expiresAt: number;
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64);
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function getAdminSession(): AdminSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdminSession>;
    if (
      typeof parsed.email !== 'string' ||
      (parsed.role !== 'admin' && parsed.role !== 'editor') ||
      (parsed.mode !== 'firebase' && parsed.mode !== 'prototype') ||
      typeof parsed.expiresAt !== 'number' ||
      Date.now() > parsed.expiresAt
    ) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return parsed as AdminSession;
  } catch {
    return null;
  }
}

export function signOutAdmin(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function signInAdmin(
  email: string,
  password: string
): Promise<{ ok: true; session: AdminSession } | { ok: false; error: string }> {
  const cleanEmail = email.trim();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid admin email address.' };
  }
  if (!password) {
    return { ok: false, error: 'Please enter your password.' };
  }

  const fbConfig = getFirebaseConfig();

  if (fbConfig) {
    try {
      const res = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(fbConfig.apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail, password, returnSecureToken: true }),
        }
      );

      if (!res.ok) {
        return { ok: false, error: 'Invalid email or password for Firebase Admin.' };
      }

      const data = (await res.json()) as { idToken?: string; expiresIn?: string; email?: string };
      if (!data.idToken) {
        return { ok: false, error: 'Authentication failed: missing token.' };
      }

      const claims = decodeJwtPayload(data.idToken);
      const role: 'admin' | 'editor' | null =
        claims?.admin === true ? 'admin' : claims?.editor === true ? 'editor' : null;
      if (!role) {
        return {
          ok: false,
          error: 'This account does not have admin or editor permissions.',
        };
      }

      const expiresInSec = Number(data.expiresIn ?? 3600);
      const session: AdminSession = {
        email: data.email || cleanEmail,
        role,
        mode: 'firebase',
        idToken: data.idToken,
        expiresAt: Date.now() + expiresInSec * 1000,
      };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      return { ok: true, session };
    } catch {
      return { ok: false, error: 'Unable to reach Firebase Authentication.' };
    }
  }

  // Local Prototype Mode fallback when Firebase env vars are unset
  if (password !== PROTOTYPE_ADMIN_PASSCODE) {
    return { ok: false, error: 'Incorrect prototype passcode.' };
  }

  const session: AdminSession = {
    email: cleanEmail,
    role: 'admin',
    mode: 'prototype',
    expiresAt: Date.now() + 8 * 60 * 60 * 1000,
  };
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
  return { ok: true, session };
}
