import { getFirebaseConfig } from './firebaseSnapshotAdapter.ts';

const SESSION_KEY = 'gdd-admin-session-v1';

export interface AdminSession {
  email: string;
  role: 'admin' | 'editor';
  mode: 'firebase';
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
    const parsed = JSON.parse(raw) as Partial<AdminSession> & { mode?: string };
    // Drop legacy prototype-mode sessions (shared passcode removed)
    if (
      typeof parsed.email !== 'string' ||
      (parsed.role !== 'admin' && parsed.role !== 'editor') ||
      parsed.mode !== 'firebase' ||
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

export function getAuthSignInUrl(
  apiKey: string,
  env: Record<string, string | undefined> = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {}
): string {
  const emulatorHost = env.VITE_FIREBASE_AUTH_EMULATOR_HOST?.trim();
  const base = emulatorHost
    ? `http://${emulatorHost}/identitytoolkit.googleapis.com`
    : 'https://identitytoolkit.googleapis.com';
  return `${base}/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`;
}

export async function signInAdmin(
  email: string,
  password: string,
  options?: { env?: Record<string, string | undefined>; fetchFn?: typeof fetch }
): Promise<{ ok: true; session: AdminSession } | { ok: false; error: string }> {
  const cleanEmail = email.trim();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid admin email address.' };
  }
  if (!password) {
    return { ok: false, error: 'Please enter your password.' };
  }

  const fbConfig = getFirebaseConfig(options?.env);
  if (!fbConfig) {
    return {
      ok: false,
      error: 'Admin requires Firebase Authentication. Set VITE_FIREBASE_PROJECT_ID and VITE_FIREBASE_API_KEY.',
    };
  }

  const fetchImpl = options?.fetchFn ?? fetch;

  try {
    const res = await fetchImpl(getAuthSignInUrl(fbConfig.apiKey, options?.env), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, password, returnSecureToken: true }),
    });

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
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage errors in privacy-restricted or private browsing contexts
    }
    return { ok: true, session };
  } catch {
    return { ok: false, error: 'Unable to reach Firebase Authentication.' };
  }
}
