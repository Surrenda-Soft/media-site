import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parseServiceAccountJson } from './service-account.mjs';

/**
 * Automated Firebase Backend Setup via Service Account (zero external npm dependencies).
 *
 * Usage:
 *   node scripts/setup-firebase-backend.mjs \
 *     --admin-email admin@gooddeedday.org.au \
 *     --admin-password <strong-password> \
 *     [--region australia-southeast1] [--year 2026] [--dry-run]
 *
 * Auth:
 *   Reads `GOOGLE_APPLICATION_CREDENTIALS` (file path) or `FIREBASE_SERVICE_ACCOUNT_JSON` (raw JSON).
 *   Never prints secret values or API keys to stdout.
 */

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');

function getArg(flag, fallback = '') {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
}

const adminEmail = getArg('--admin-email').trim();
const adminPassword = getArg('--admin-password');
const region = getArg('--region', 'australia-southeast1');
const campaignYear = Number(getArg('--year', '2026'));
const envFile = getArg('--out-env', '.env.local');
const projectAlias = getArg('--alias', 'default');

function loadServiceAccount() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return parseServiceAccountJson(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  }
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return parseServiceAccountJson(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8'));
  }
  throw new Error('Missing GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_SERVICE_ACCOUNT_JSON');
}

function base64Url(input) {
  return Buffer.from(input).toString('base64url');
}

async function getAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64Url(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/cloud-platform',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  );
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${header}.${payload}`);
  const signature = signer.sign(sa.private_key, 'base64url');
  const assertion = `${header}.${payload}.${signature}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!res.ok) {
    throw new Error(`OAuth token exchange failed (${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  return data.access_token;
}

async function apiJson(url, token, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  return { ok: res.ok, status: res.status, json };
}

async function pollOperation(opName, token, base = 'https://firebase.googleapis.com/v1beta1') {
  for (let i = 0; i < 30; i += 1) {
    const res = await apiJson(`${base}/${opName}`, token);
    if (!res.ok) throw new Error(`Operation poll failed (${res.status}): ${JSON.stringify(res.json)}`);
    if (res.json?.done) {
      if (res.json.error) throw new Error(`Operation error: ${JSON.stringify(res.json.error)}`);
      return res.json.response ?? res.json;
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error(`Timed out waiting for operation ${opName}`);
}

async function ensureFirebaseProject(projectId, token) {
  const check = await apiJson(`https://firebase.googleapis.com/v1beta1/projects/${projectId}`, token);
  if (check.ok) {
    console.log(`[ok] Firebase already enabled on ${projectId}`);
    return;
  }
  console.log(`[setup] Adding Firebase to GCP project ${projectId}...`);
  const add = await apiJson(`https://firebase.googleapis.com/v1beta1/projects/${projectId}:addFirebase`, token, {
    method: 'POST',
    body: JSON.stringify({}),
  });
  if (!add.ok) {
    throw new Error(`addFirebase failed (${add.status}): ${JSON.stringify(add.json)}`);
  }
  if (add.json?.name && !add.json.done) {
    await pollOperation(add.json.name, token);
  }
  console.log(`[ok] Firebase enabled on ${projectId}`);
}

async function ensureFirestoreDatabase(projectId, token) {
  const dbUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)`;
  const existing = await apiJson(dbUrl, token);
  if (existing.ok) {
    console.log(`[ok] Firestore (default) database exists (${existing.json?.locationId || region})`);
    return;
  }
  console.log(`[setup] Creating Firestore (default) database in ${region}...`);
  const create = await apiJson(
    `https://firestore.googleapis.com/v1/projects/${projectId}/databases?databaseId=(default)`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        locationId: region,
        type: 'FIRESTORE_NATIVE',
      }),
    }
  );
  if (!create.ok) {
    throw new Error(`Create Firestore database failed (${create.status}): ${JSON.stringify(create.json)}`);
  }
  if (create.json?.name && !create.json.done) {
    await pollOperation(create.json.name, token, 'https://firestore.googleapis.com/v1');
  }
  console.log(`[ok] Firestore (default) database created in ${region}`);
}

async function ensureWebAppAndConfig(projectId, token) {
  const listRes = await apiJson(`https://firebase.googleapis.com/v1beta1/projects/${projectId}/webApps`, token);
  let appId = listRes.json?.apps?.[0]?.appId;

  if (!appId) {
    console.log('[setup] Registering Firebase Web App (Good Deed Day Web)...');
    const createRes = await apiJson(`https://firebase.googleapis.com/v1beta1/projects/${projectId}/webApps`, token, {
      method: 'POST',
      body: JSON.stringify({ displayName: 'Good Deed Day Web' }),
    });
    if (!createRes.ok) {
      throw new Error(`Create Web App failed (${createRes.status}): ${JSON.stringify(createRes.json)}`);
    }
    const created = createRes.json?.name && !createRes.json.done
      ? await pollOperation(createRes.json.name, token)
      : createRes.json;
    appId = created.appId;
  }

  const cfgRes = await apiJson(
    `https://firebase.googleapis.com/v1beta1/projects/${projectId}/webApps/${encodeURIComponent(appId)}/config`,
    token
  );
  if (!cfgRes.ok) {
    throw new Error(`Fetch Web App config failed (${cfgRes.status}): ${JSON.stringify(cfgRes.json)}`);
  }
  console.log(`[ok] Web App config retrieved (appId: ${appId})`);
  return cfgRes.json;
}

async function ensureAuthAndAdmin(projectId, token) {
  // Initialize Firebase Auth / Identity Platform on the project if not yet initialized
  const initRes = await apiJson(
    `https://identitytoolkit.googleapis.com/v2/projects/${projectId}/identityPlatform:initializeAuth`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({}),
    }
  );
  const alreadyInitialized =
    initRes.status === 409 ||
    (initRes.status === 400 &&
      String(initRes.json?.error?.message || '').includes('already been enabled'));
  if (!initRes.ok && !alreadyInitialized) {
    throw new Error(`initializeAuth failed (${initRes.status}): ${JSON.stringify(initRes.json)}`);
  }

  // Enable Email/Password provider in Identity Toolkit config
  const cfgUrl = `https://identitytoolkit.googleapis.com/admin/v2/projects/${projectId}/config?updateMask=signIn.email`;
  const cfgRes = await apiJson(cfgUrl, token, {
    method: 'PATCH',
    body: JSON.stringify({
      signIn: {
        email: { enabled: true, passwordRequired: true },
      },
    }),
  });
  if (!cfgRes.ok) {
    throw new Error(`Enable Email/Password sign-in failed (${cfgRes.status}): ${JSON.stringify(cfgRes.json)}`);
  }
  console.log('[ok] Identity Toolkit Email/Password sign-in enabled');

  if (!adminEmail) {
    console.log('[skip] --admin-email not provided; skipping admin user creation');
    return;
  }

  const lookup = await apiJson(
    `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:lookup`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({ email: [adminEmail] }),
    }
  );

  let localId = lookup.json?.users?.[0]?.localId;
  if (!localId) {
    if (!adminPassword) {
      throw new Error('Admin user does not exist yet; pass --admin-password to create it.');
    }
    const signUp = await apiJson(
      `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({
          email: adminEmail,
          password: adminPassword,
          emailVerified: true,
        }),
      }
    );
    if (!signUp.ok) {
      throw new Error(`Create admin user failed (${signUp.status}): ${JSON.stringify(signUp.json)}`);
    }
    localId = signUp.json.localId;
    console.log(`[ok] Created admin user ${adminEmail}`);
  } else {
    console.log(`[ok] Found existing user ${adminEmail}`);
  }

  const updateClaims = await apiJson(
    `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:update`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        localId,
        customAttributes: JSON.stringify({ admin: true }),
      }),
    }
  );
  if (!updateClaims.ok) {
    throw new Error(`Set admin claim failed (${updateClaims.status}): ${JSON.stringify(updateClaims.json)}`);
  }
  console.log(`[ok] Assigned { admin: true } custom claim to ${adminEmail}`);
}

function encodeVal(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(encodeVal) } };
  if (typeof v === 'object') {
    const fields = {};
    for (const [k, child] of Object.entries(v)) {
      if (child !== undefined) fields[k] = encodeVal(child);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(v) };
}

async function seedSnapshotsIfAbsent(projectId, token) {
  const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
  const nowIso = new Date().toISOString();

  const mapPath = `publicSnapshots/map-${campaignYear}`;
  const mapGet = await apiJson(`${base}/${mapPath}`, token);
  if (mapGet.status === 404) {
    const mapPayload = {
      campaignYear,
      totalDeeds: 0,
      communitiesIlluminated: 0,
      statesParticipating: 0,
      stateBreakdown: { NSW: 0, VIC: 0, QLD: 0, WA: 0, SA: 0, TAS: 0, ACT: 0, NT: 0 },
      countsByLocality: {},
      updatedAt: nowIso,
    };
    const fields = {};
    for (const [k, v] of Object.entries(mapPayload)) fields[k] = encodeVal(v);
    const put = await apiJson(`${base}/${mapPath}`, token, {
      method: 'PATCH',
      body: JSON.stringify({ fields }),
    });
    if (!put.ok) throw new Error(`Seed ${mapPath} failed (${put.status})`);
    console.log(`[ok] Seeded ${mapPath}`);
  } else {
    console.log(`[ok] ${mapPath} already exists`);
  }

  const sitePath = 'publicSnapshots/site-content';
  const siteGet = await apiJson(`${base}/${sitePath}`, token);
  if (siteGet.status === 404) {
    const sitePayload = {
      settings: {
        campaignYear,
        campaignDateLabel: '14 December',
        launchDateLabel: 'Monday, 14 December 2026',
        launchTimeLabel: '8 am',
        launchLocationLabel: 'Bondi Beach, Sydney',
        launchIsProvisional: true,
        showStoryVideo: false,
        storyVideoUrl: '',
        showSocialSection: false,
        socialLinks: { facebook: '', instagram: '', linkedin: '', youtube: '' },
        initiatingAttribution: 'Good Deed Day Australia Initiative (Attribution pending confirmation)',
      },
      statements: [],
      organisations: [],
      mediaReleases: [],
      mediaCoverage: [],
      resources: [],
      updatedAt: nowIso,
    };
    const fields = {};
    for (const [k, v] of Object.entries(sitePayload)) fields[k] = encodeVal(v);
    const put = await apiJson(`${base}/${sitePath}`, token, {
      method: 'PATCH',
      body: JSON.stringify({ fields }),
    });
    if (!put.ok) throw new Error(`Seed ${sitePath} failed (${put.status})`);
    console.log(`[ok] Seeded ${sitePath}`);
  } else {
    console.log(`[ok] ${sitePath} already exists`);
  }
}

function writeLocalConfigs(projectId, webConfig) {
  const rcPath = path.resolve('.firebaserc');
  let existingRc = { projects: {} };
  if (fs.existsSync(rcPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(rcPath, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        existingRc = { ...parsed, projects: { ...(parsed.projects ?? {}) } };
      }
    } catch {
      // Overwrite invalid .firebaserc
    }
  }
  existingRc.projects[projectAlias] = projectId;
  fs.writeFileSync(rcPath, JSON.stringify(existingRc, null, 2) + '\n', 'utf8');
  console.log(`[ok] Updated .firebaserc (${projectAlias}: ${projectId})`);

  const envPath = path.resolve(envFile);
  const envLines = [
    `VITE_FIREBASE_API_KEY=${webConfig.apiKey || ''}`,
    `VITE_FIREBASE_AUTH_DOMAIN=${webConfig.authDomain || `${projectId}.firebaseapp.com`}`,
    `VITE_FIREBASE_PROJECT_ID=${webConfig.projectId || projectId}`,
    `VITE_FIREBASE_STORAGE_BUCKET=${webConfig.storageBucket || `${projectId}.firebasestorage.app`}`,
    `VITE_FIREBASE_MESSAGING_SENDER_ID=${webConfig.messagingSenderId || ''}`,
    `VITE_FIREBASE_APP_ID=${webConfig.appId || ''}`,
    `VITE_CAMPAIGN_YEAR=${campaignYear}`,
    `VITE_SITE_URL=https://${projectId}.web.app`,
  ];
  fs.writeFileSync(envPath, envLines.join('\n') + '\n', 'utf8');
  console.log(`[ok] Wrote git-ignored ${envFile}`);
}

async function main() {
  const sa = loadServiceAccount();
  const projectId = sa.project_id;
  if (!projectId) throw new Error('Service account JSON missing project_id');

  if (dryRun) {
    console.log(`[dry-run] Would configure Firebase project ${projectId} in ${region}`);
    return;
  }

  const token = await getAccessToken(sa);
  await ensureFirebaseProject(projectId, token);
  await ensureFirestoreDatabase(projectId, token);
  const webConfig = await ensureWebAppAndConfig(projectId, token);
  await ensureAuthAndAdmin(projectId, token);
  await seedSnapshotsIfAbsent(projectId, token);
  writeLocalConfigs(projectId, webConfig);

  console.log('\nBackend setup complete. Next: npm run build && npx firebase-tools deploy');
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
