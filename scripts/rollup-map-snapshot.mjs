import crypto from 'node:crypto';
import fs from 'node:fs';
import { cloneCategoriesByLocality, incrementLocalityCategory } from '../functions/mapSnapshotHelpers.js';
import { parseServiceAccountJson } from './service-account.mjs';

/**
 * Spark-compatible incremental rollup script:
 * Reads only new `goodDeeds` since `systemMeta/rollup-{year}.lastProcessedAt`
 * and updates `publicSnapshots/map-{year}` in a single Firestore write.
 *
 * Usage:
 *   node scripts/rollup-map-snapshot.mjs [--year 2026] [--dry-run]
 *
 * Auth:
 *   Set `FIREBASE_SERVICE_ACCOUNT_JSON` (raw JSON) or `GOOGLE_APPLICATION_CREDENTIALS` (file path).
 */

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const rebuild = args.includes('--rebuild');
const yearIdx = args.indexOf('--year');
const campaignYear = yearIdx !== -1 ? Number(args[yearIdx + 1]) : Number(process.env.VITE_CAMPAIGN_YEAR || 2026);

if (!Number.isInteger(campaignYear) || campaignYear < 2026 || campaignYear > 2100) {
  console.error(`Invalid campaign year: ${campaignYear}`);
  process.exit(1);
}

function loadServiceAccount() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return parseServiceAccountJson(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  }
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return parseServiceAccountJson(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8'));
  }
  throw new Error('Missing FIREBASE_SERVICE_ACCOUNT_JSON or GOOGLE_APPLICATION_CREDENTIALS');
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
      scope: 'https://www.googleapis.com/auth/datastore',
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

function decodeVal(v) {
  if (!v) return undefined;
  if ('nullValue' in v) return null;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('stringValue' in v) return v.stringValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) {
    return (v.arrayValue?.values ?? []).map(decodeVal);
  }
  if ('mapValue' in v) {
    const out = {};
    for (const [k, child] of Object.entries(v.mapValue?.fields ?? {})) {
      out[k] = decodeVal(child);
    }
    return out;
  }
  return undefined;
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

function suburbFromLocalityId(localityId, postcode) {
  if (!localityId || typeof localityId !== 'string') {
    return postcode ? `Postcode ${postcode}` : 'Australia';
  }
  const parts = localityId.split('-');
  const slugParts = parts.length > 2 ? parts.slice(2) : parts;
  return slugParts
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : ''))
    .join(' ')
    .trim();
}

async function getDoc(baseUrl, token, docPath) {
  const res = await fetch(`${baseUrl}/documents/${docPath}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GET ${docPath} failed (${res.status})`);
  const json = await res.json();
  const out = {};
  for (const [k, v] of Object.entries(json.fields ?? {})) {
    out[k] = decodeVal(v);
  }
  return out;
}

async function patchDoc(baseUrl, token, docPath, obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) fields[k] = encodeVal(v);
  }
  const res = await fetch(`${baseUrl}/documents/${docPath}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) throw new Error(`PATCH ${docPath} failed (${res.status}): ${await res.text()}`);
}

async function queryNewDeeds(baseUrl, token, year, sinceIso) {
  const filters = [
    {
      fieldFilter: {
        field: { fieldPath: 'campaignYear' },
        op: 'EQUAL',
        value: { integerValue: String(year) },
      },
    },
  ];
  if (sinceIso) {
    filters.push({
      fieldFilter: {
        field: { fieldPath: 'createdAt' },
        op: 'GREATER_THAN',
        value: { stringValue: sinceIso },
      },
    });
  }

  const res = await fetch(`${baseUrl}/documents:runQuery`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'goodDeeds' }],
        where: { compositeFilter: { op: 'AND', filters } },
        orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'ASCENDING' }],
        limit: 5000,
      },
    }),
  });
  if (!res.ok) throw new Error(`runQuery goodDeeds failed (${res.status}): ${await res.text()}`);
  const rows = await res.json();
  return rows
    .filter((r) => r.document?.fields)
    .map((r) => {
      const out = {};
      for (const [k, v] of Object.entries(r.document.fields)) {
        out[k] = decodeVal(v);
      }
      const nameParts = String(r.document.name || '').split('/');
      out.id = nameParts[nameParts.length - 1] || '';
      return out;
    });
}

async function main() {
  const sa = loadServiceAccount();
  const projectId = sa.project_id;
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)`;
  const token = await getAccessToken(sa);

  const metaPath = `systemMeta/rollup-${campaignYear}`;
  const snapshotPath = `publicSnapshots/map-${campaignYear}`;

  const [meta, existingSnapshot] = await Promise.all([
    getDoc(baseUrl, token, metaPath),
    getDoc(baseUrl, token, snapshotPath),
  ]);

  const sinceIso = rebuild ? '' : meta?.lastProcessedAt || '';
  const newDeeds = await queryNewDeeds(baseUrl, token, campaignYear, sinceIso);

  if (!rebuild && newDeeds.length === 0 && existingSnapshot) {
    console.log(`No new goodDeeds since ${sinceIso || 'beginning'}. Snapshot is up to date.`);
    return;
  }

  const countsByLocality = rebuild ? {} : { ...(existingSnapshot?.countsByLocality ?? {}) };
  const categoriesByLocality = rebuild ? {} : cloneCategoriesByLocality(existingSnapshot?.categoriesByLocality);
  const stateBreakdown = rebuild ? {} : { ...(existingSnapshot?.stateBreakdown ?? {}) };
  const categoryBreakdown = rebuild ? {} : { ...(existingSnapshot?.categoryBreakdown ?? {}) };
  let recentDeeds = rebuild
    ? []
    : Array.isArray(existingSnapshot?.recentDeeds)
      ? [...existingSnapshot.recentDeeds]
      : [];
  let totalDeeds = rebuild ? 0 : Number(existingSnapshot?.totalDeeds ?? 0);
  let latestCreatedAt = sinceIso;

  for (const deed of newDeeds) {
    if (deed.moderationStatus === 'hidden') continue;
    const locId = deed.localityId;
    const st = deed.state;
    const cat = deed.category || 'Other good deed';
    if (locId) {
      countsByLocality[locId] = Number(countsByLocality[locId] ?? 0) + 1;
      incrementLocalityCategory(categoriesByLocality, locId, cat);
      totalDeeds += 1;
    }
    if (st) {
      stateBreakdown[st] = Number(stateBreakdown[st] ?? 0) + 1;
    }
    categoryBreakdown[cat] = Number(categoryBreakdown[cat] ?? 0) + 1;
    recentDeeds = [
      {
        id: deed.id || `${locId}-${deed.createdAt}`,
        localityId: locId,
        suburb: suburbFromLocalityId(locId, deed.postcode),
        state: st,
        postcode: deed.postcode,
        category: cat,
        createdAt: deed.createdAt,
      },
      ...recentDeeds.filter((item) => item && item.id !== deed.id),
    ].slice(0, 25);
    if (deed.createdAt && deed.createdAt > latestCreatedAt) {
      latestCreatedAt = deed.createdAt;
    }
  }

  const communitiesIlluminated = Object.values(countsByLocality).filter((c) => Number(c) > 0).length;
  const statesParticipating = Object.values(stateBreakdown).filter((c) => Number(c) > 0).length;
  const nowIso = new Date().toISOString();

  const nextSnapshot = {
    campaignYear,
    totalDeeds,
    communitiesIlluminated,
    statesParticipating,
    stateBreakdown,
    categoryBreakdown,
    countsByLocality,
    categoriesByLocality,
    recentDeeds,
    updatedAt: nowIso,
  };

  if (dryRun) {
    console.log('[dry-run] Would write snapshot:', JSON.stringify(nextSnapshot, null, 2));
    return;
  }

  await patchDoc(baseUrl, token, snapshotPath, nextSnapshot);
  await patchDoc(baseUrl, token, metaPath, {
    lastProcessedAt: latestCreatedAt || nowIso,
    totalProcessed: Number(meta?.totalProcessed ?? 0) + newDeeds.length,
    updatedAt: nowIso,
  });

  console.log(`Rolled up ${newDeeds.length} deeds into ${snapshotPath} (total: ${totalDeeds}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
