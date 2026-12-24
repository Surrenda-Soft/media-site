import fs from 'node:fs';
import path from 'node:path';
import { expect, type Page } from '@playwright/test';
import { getLocationById } from '../../../src/data/australianLocations.ts';

const FULL_SUBURB_BY_ID: Map<string, string> = (() => {
  const map = new Map<string, string>();
  try {
    const jsonPath = path.resolve(process.cwd(), 'public/data/au-locations.json');
    const rows = JSON.parse(fs.readFileSync(jsonPath, 'utf8')) as Array<[string, string, ...unknown[]]>;
    for (const row of rows) {
      if (Array.isArray(row) && typeof row[0] === 'string' && typeof row[1] === 'string') {
        map.set(row[0], row[1]);
      }
    }
  } catch {
    // Fallback to starter locations if file not found
  }
  return map;
})();

function resolveSuburbName(localityId: string): string {
  return FULL_SUBURB_BY_ID.get(localityId) ?? getLocationById(localityId)?.suburb ?? localityId;
}

// 1x1 transparent PNG (68 bytes)
export const TINY_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

export const TINY_PDF_BUFFER = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n',
  'utf-8'
);

export interface BucketObject {
  name: string;
  contentType: string;
  bytes: Buffer;
}

export interface SimFirestoreValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  nullValue?: null;
  timestampValue?: string;
  arrayValue?: { values?: SimFirestoreValue[] };
  mapValue?: { fields?: Record<string, SimFirestoreValue> };
}

export interface SimulatedDeedRecord {
  id: string;
  fields: Record<string, SimFirestoreValue>;
}

export interface SimulatedEnquiryRecord {
  id: string;
  fields: Record<string, SimFirestoreValue>;
}

export interface FirebaseSimulatorOptions {
  validPassword?: string;
  nonAdminEmails?: string[];
  editorEmails?: string[];
}

export function makeJwt(email: string, claims: Record<string, unknown> = { admin: true }): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      email,
      ...claims,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
  ).toString('base64url');
  return `${header}.${payload}.simulated-signature`;
}

function encodeSimValue(value: unknown): SimFirestoreValue {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (typeof value === 'string') return { stringValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encodeSimValue) } };
  if (typeof value === 'object') {
    const fields: Record<string, SimFirestoreValue> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) fields[k] = encodeSimValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

function decodeSimStr(val: SimFirestoreValue | undefined, fallback = ''): string {
  return val?.stringValue ?? fallback;
}

function buildMapSnapshotFields(goodDeeds: SimulatedDeedRecord[], campaignYear = 2026) {
  const countsByLocality: Record<string, number> = {};
  const categoriesByLocality: Record<string, Record<string, number>> = {};
  const stateBreakdown: Record<string, number> = {};
  const recentDeeds: Array<Record<string, unknown>> = [];

  for (const doc of [...goodDeeds].reverse()) {
    const mod = decodeSimStr(doc.fields.moderationStatus, 'approved');
    if (mod === 'hidden') continue;

    const localityId = decodeSimStr(doc.fields.localityId);
    const state = decodeSimStr(doc.fields.state);
    const postcode = decodeSimStr(doc.fields.postcode);
    const category = decodeSimStr(doc.fields.category);
    const createdAt = decodeSimStr(doc.fields.createdAt);

    if (localityId) {
      countsByLocality[localityId] = (countsByLocality[localityId] ?? 0) + 1;
      if (category) {
        const locCats = categoriesByLocality[localityId] ?? {};
        locCats[category] = (locCats[category] ?? 0) + 1;
        categoriesByLocality[localityId] = locCats;
      }
    }
    if (state) {
      stateBreakdown[state] = (stateBreakdown[state] ?? 0) + 1;
    }

    if (recentDeeds.length < 25) {
      recentDeeds.push({
        id: doc.id,
        localityId,
        suburb: resolveSuburbName(localityId),
        state,
        postcode,
        category,
        createdAt,
      });
    }
  }

  const totalDeeds = Object.values(countsByLocality).reduce((sum, n) => sum + n, 0);
  const communitiesIlluminated = Object.keys(countsByLocality).length;
  const statesParticipating = Object.values(stateBreakdown).filter((n) => n > 0).length;

  return {
    campaignYear: { integerValue: String(campaignYear) },
    totalDeeds: { integerValue: String(totalDeeds) },
    communitiesIlluminated: { integerValue: String(communitiesIlluminated) },
    statesParticipating: { integerValue: String(statesParticipating) },
    stateBreakdown: encodeSimValue(stateBreakdown),
    countsByLocality: encodeSimValue(countsByLocality),
    categoriesByLocality: encodeSimValue(categoriesByLocality),
    recentDeeds: encodeSimValue(recentDeeds),
    updatedAt: { stringValue: new Date().toISOString() },
  };
}

export async function attachFirebaseSimulators(page: Page, options: FirebaseSimulatorOptions = {}) {
  const bucket = new Map<string, BucketObject>();
  const goodDeeds: SimulatedDeedRecord[] = [];
  const enquiries: SimulatedEnquiryRecord[] = [];
  let siteContentDoc: Record<string, unknown> | null = null;
  let adminDraftsDoc: Record<string, unknown> | null = null;
  let seq = 1;

  const validPassword = options.validPassword ?? 'simulated-admin-pass';
  const nonAdminEmails = new Set((options.nonAdminEmails ?? ['viewer@gooddeedday.org.au']).map((e) => e.toLowerCase()));
  const editorEmails = new Set((options.editorEmails ?? ['editor@gooddeedday.org.au']).map((e) => e.toLowerCase()));

  // 1. Firebase Auth Simulator
  await page.route(/identitytoolkit\.googleapis\.com\/v1\/accounts:signInWithPassword/, async (route) => {
    const body = route.request().postDataJSON() as { email?: string; password?: string };
    const email = (body?.email ?? 'admin@gooddeedday.org.au').trim();
    const password = body?.password ?? '';

    if (password !== validPassword) {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({ error: { code: 400, message: 'INVALID_PASSWORD' } }),
      });
      return;
    }

    const lower = email.toLowerCase();
    const claims: Record<string, unknown> = nonAdminEmails.has(lower)
      ? {}
      : editorEmails.has(lower)
        ? { editor: true }
        : { admin: true };

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        idToken: makeJwt(email, claims),
        email,
        expiresIn: '3600',
      }),
    });
  });

  // 2. Firebase Storage Bucket Simulator
  await page.route(/firebasestorage\.googleapis\.com\/v0\/b\/[^/]+\/o/, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const method = req.method();

    if (method === 'POST' && url.searchParams.get('uploadType') === 'media') {
      const authHeader = req.headers()['authorization'] ?? '';
      expect(authHeader).toMatch(/^Bearer\s+\S+/);

      const objectName = url.searchParams.get('name') ?? '';
      const contentType = req.headers()['content-type'] ?? 'application/octet-stream';
      const bytes = req.postDataBuffer() ?? Buffer.alloc(0);

      expect(objectName).toMatch(/^cms\/(logos|photos|resources)\//);
      expect(bytes.length).toBeGreaterThan(0);

      bucket.set(objectName, { name: objectName, contentType, bytes });

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          name: objectName,
          contentType,
          size: String(bytes.length),
          downloadTokens: 'sim-token-123',
        }),
      });
      return;
    }

    if (method === 'GET' && url.searchParams.get('alt') === 'media') {
      const match = url.pathname.match(/\/o\/(.+)$/);
      const encodedName = match?.[1] ?? '';
      const objectName = decodeURIComponent(encodedName);
      const stored = bucket.get(objectName);

      if (!stored) {
        await route.fulfill({ status: 404, body: 'Not found in simulated bucket' });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: stored.contentType,
        body: stored.bytes,
      });
      return;
    }

    await route.fallback();
  });

  // 3. Firestore REST Simulator
  await page.route(/firestore\.googleapis\.com\/v1\/projects\/[^/]+\/databases\/\(default\)\/documents/, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const method = req.method();
    const basePrefix = 'projects/good-deed-day-au/databases/(default)/documents';

    // :runQuery for Admin queues
    if (url.pathname.endsWith(':runQuery') && method === 'POST') {
      const body = req.postDataJSON() as { structuredQuery?: { from?: Array<{ collectionId?: string }> } };
      const collectionId = body?.structuredQuery?.from?.[0]?.collectionId;

      if (collectionId === 'goodDeeds') {
        const rows = [...goodDeeds].reverse().map((doc) => ({
          document: {
            name: `${basePrefix}/goodDeeds/${doc.id}`,
            fields: doc.fields,
          },
        }));
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(rows),
        });
        return;
      }

      if (collectionId === 'contactEnquiries') {
        const rows = [...enquiries].reverse().map((doc) => ({
          document: {
            name: `${basePrefix}/contactEnquiries/${doc.id}`,
            fields: doc.fields,
          },
        }));
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(rows),
        });
        return;
      }

      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
      return;
    }

    // publicSnapshots/site-content
    if (url.pathname.endsWith('/publicSnapshots/site-content')) {
      if (method === 'PATCH') {
        const authHeader = req.headers()['authorization'] ?? '';
        expect(authHeader).toMatch(/^Bearer\s+\S+/);
        siteContentDoc = req.postDataJSON() as Record<string, unknown>;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            name: `${basePrefix}/publicSnapshots/site-content`,
            ...siteContentDoc,
          }),
        });
        return;
      }

      if (method === 'GET') {
        if (!siteContentDoc) {
          await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: { code: 404 } }) });
          return;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            name: `${basePrefix}/publicSnapshots/site-content`,
            ...siteContentDoc,
          }),
        });
        return;
      }
    }

    // campaignSettings/admin-drafts
    if (url.pathname.endsWith('/campaignSettings/admin-drafts')) {
      if (method === 'PATCH') {
        const authHeader = req.headers()['authorization'] ?? '';
        expect(authHeader).toMatch(/^Bearer\s+\S+/);
        adminDraftsDoc = req.postDataJSON() as Record<string, unknown>;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            name: `${basePrefix}/campaignSettings/admin-drafts`,
            ...adminDraftsDoc,
          }),
        });
        return;
      }

      if (method === 'GET') {
        if (!adminDraftsDoc) {
          await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: { code: 404 } }) });
          return;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            name: `${basePrefix}/campaignSettings/admin-drafts`,
            ...adminDraftsDoc,
          }),
        });
        return;
      }
    }

    // publicSnapshots/map-{year}
    if (url.pathname.includes('/publicSnapshots/map-') && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          name: `${basePrefix}/publicSnapshots/map-2026`,
          fields: buildMapSnapshotFields(goodDeeds, 2026),
        }),
      });
      return;
    }

    // goodDeeds collection create
    if (url.pathname.endsWith('/documents/goodDeeds') && method === 'POST') {
      const body = req.postDataJSON() as { fields?: Record<string, SimFirestoreValue> };
      const id = `sim-deed-${seq++}`;
      const record: SimulatedDeedRecord = {
        id,
        fields: body.fields ?? {},
      };
      goodDeeds.push(record);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          name: `${basePrefix}/goodDeeds/${id}`,
          fields: record.fields,
        }),
      });
      return;
    }

    // goodDeeds/{id} moderation PATCH & DELETE
    const deedMatch = url.pathname.match(/\/documents\/goodDeeds\/([^/]+)$/);
    if (deedMatch) {
      const deedId = decodeURIComponent(deedMatch[1]);
      const authHeader = req.headers()['authorization'] ?? '';
      expect(authHeader).toMatch(/^Bearer\s+\S+/);

      if (method === 'PATCH') {
        const body = req.postDataJSON() as { fields?: Record<string, SimFirestoreValue> };
        const existing = goodDeeds.find((d) => d.id === deedId);
        if (!existing) {
          await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: { code: 404 } }) });
          return;
        }
        existing.fields = { ...existing.fields, ...(body.fields ?? {}) };
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ name: `${basePrefix}/goodDeeds/${deedId}`, fields: existing.fields }),
        });
        return;
      }

      if (method === 'DELETE') {
        const idx = goodDeeds.findIndex((d) => d.id === deedId);
        if (idx !== -1) goodDeeds.splice(idx, 1);
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) });
        return;
      }
    }

    // contactEnquiries collection create
    if (url.pathname.endsWith('/documents/contactEnquiries') && method === 'POST') {
      const body = req.postDataJSON() as { fields?: Record<string, SimFirestoreValue> };
      const id = `sim-enq-${seq++}`;
      const record: SimulatedEnquiryRecord = {
        id,
        fields: body.fields ?? {},
      };
      enquiries.push(record);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          name: `${basePrefix}/contactEnquiries/${id}`,
          fields: record.fields,
        }),
      });
      return;
    }

    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) });
  });

  // 4. Simulated YouTube / Vimeo Thumbnail routes
  await page.route(/img\.youtube\.com\/vi\/[^/]+\/hqdefault\.jpg/, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'image/png',
      body: TINY_PNG_BUFFER,
    });
  });

  await page.route(/vumbnail\.com\/[^/]+\.jpg/, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'image/png',
      body: TINY_PNG_BUFFER,
    });
  });

  return {
    bucket,
    goodDeeds,
    enquiries,
    getSiteContentDoc: () => siteContentDoc,
    getAdminDraftsDoc: () => adminDraftsDoc,
  };
}
