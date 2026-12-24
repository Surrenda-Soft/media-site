import { getLocationById, type AustralianState } from '../data/australianLocations.ts';
import type {
  CampaignResource,
  CampaignSettings,
  ContactEnquiry,
  GoodDeedCategory,
  GoodDeedSubmission,
  LocalityAggregate,
  MediaCoverageItem,
  MediaRelease,
  ModerationStatus,
  NationalStats,
  PublicDeedFeedItem,
  StatementOfSupport,
  SupportingOrganisation,
} from '../types/campaign.ts';

export const MAP_CACHE_TTL_MS = 30 * 1000; // 30 seconds
export const SITE_CONTENT_CACHE_TTL_MS = 60 * 1000; // 60 seconds

export interface FirebaseRuntimeConfig {
  projectId: string;
  apiKey: string;
  firestoreEmulatorHost?: string;
}

export interface MapSnapshotDocument {
  campaignYear: number;
  totalDeeds: number;
  communitiesIlluminated: number;
  statesParticipating: number;
  stateBreakdown: Partial<Record<AustralianState, number>>;
  categoryBreakdown?: Partial<Record<GoodDeedCategory, number>>;
  countsByLocality: Record<string, number>;
  categoriesByLocality?: Record<string, Partial<Record<GoodDeedCategory, number>>>;
  recentDeeds?: PublicDeedFeedItem[];
  updatedAt: string;
}

export interface SiteContentSnapshotDocument {
  settings: Partial<CampaignSettings>;
  statements: StatementOfSupport[];
  organisations: SupportingOrganisation[];
  mediaReleases: MediaRelease[];
  mediaCoverage: MediaCoverageItem[];
  resources: CampaignResource[];
  updatedAt: string;
}

export interface FirestoreValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  nullValue?: null;
  timestampValue?: string;
  arrayValue?: { values?: FirestoreValue[] };
  mapValue?: { fields?: Record<string, FirestoreValue> };
}

interface CachedEnvelope<T> {
  cachedAt: number;
  data: T;
}

export function getFirebaseConfig(
  env: Record<string, string | undefined> = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {}
): FirebaseRuntimeConfig | null {
  const projectId = env.VITE_FIREBASE_PROJECT_ID?.trim();
  const apiKey = env.VITE_FIREBASE_API_KEY?.trim();
  if (!projectId || !apiKey) return null;
  const firestoreEmulatorHost = env.VITE_FIREBASE_FIRESTORE_EMULATOR_HOST?.trim();
  return firestoreEmulatorHost ? { projectId, apiKey, firestoreEmulatorHost } : { projectId, apiKey };
}

export function encodeFirestoreValue(value: unknown): FirestoreValue {
  if (value === null || value === undefined) {
    return { nullValue: null };
  }
  if (typeof value === 'boolean') {
    return { booleanValue: value };
  }
  if (typeof value === 'number') {
    if (Number.isInteger(value)) {
      return { integerValue: String(value) };
    }
    return { doubleValue: value };
  }
  if (typeof value === 'string') {
    return { stringValue: value };
  }
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map((item) => encodeFirestoreValue(item)) } };
  }
  if (typeof value === 'object') {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        fields[k] = encodeFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

export function decodeFirestoreValue(val: FirestoreValue | undefined): unknown {
  if (!val) return undefined;
  if ('nullValue' in val) return null;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return val.doubleValue;
  if ('stringValue' in val) return val.stringValue;
  if ('timestampValue' in val) return val.timestampValue;
  if ('arrayValue' in val) {
    return (val.arrayValue?.values ?? []).map((item) => decodeFirestoreValue(item));
  }
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue?.fields ?? {})) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

export function decodeFirestoreDocument<T>(doc: { fields?: Record<string, FirestoreValue> }): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(doc.fields ?? {})) {
    out[k] = decodeFirestoreValue(v);
  }
  return out as T;
}

export function getCachedSnapshot<T>(key: string, ttlMs: number, now = Date.now()): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedEnvelope<T>;
    if (typeof parsed.cachedAt !== 'number' || now - parsed.cachedAt > ttlMs) {
      return null;
    }
    return parsed.data ?? null;
  } catch {
    return null;
  }
}

export function setCachedSnapshot<T>(key: string, data: T, now = Date.now()): void {
  try {
    const envelope: CachedEnvelope<T> = { cachedAt: now, data };
    localStorage.setItem(key, JSON.stringify(envelope));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearCachedSnapshot(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

function sanitizeLocalityCategories(
  raw: Partial<Record<GoodDeedCategory, number>> | undefined
): Partial<Record<GoodDeedCategory, number>> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const cleaned: Partial<Record<GoodDeedCategory, number>> = {};
  let hasAny = false;
  for (const [cat, rawCount] of Object.entries(raw)) {
    const count = Number(rawCount);
    if (cat && Number.isFinite(count) && count > 0) {
      cleaned[cat as GoodDeedCategory] = count;
      hasAny = true;
    }
  }
  return hasAny ? cleaned : undefined;
}

export function resolveLocalityDeedTypes(
  selected: LocalityAggregate | null,
  recentDeeds: PublicDeedFeedItem[]
): GoodDeedCategory[] {
  if (!selected) return [];
  const result: GoodDeedCategory[] = [];
  const seen = new Set<GoodDeedCategory>();

  if (selected.categories) {
    const entries = Object.entries(selected.categories)
      .filter((entry): entry is [string, number] => {
        const count = Number(entry[1]);
        return Boolean(entry[0]) && Number.isFinite(count) && count > 0;
      })
      .sort((a, b) => {
        const diff = Number(b[1]) - Number(a[1]);
        return diff !== 0 ? diff : a[0].localeCompare(b[0]);
      });
    for (const [cat] of entries) {
      const typed = cat as GoodDeedCategory;
      if (!seen.has(typed)) {
        seen.add(typed);
        result.push(typed);
      }
    }
  }

  for (const deed of recentDeeds) {
    if (deed.localityId === selected.localityId && deed.category && !seen.has(deed.category)) {
      seen.add(deed.category);
      result.push(deed.category);
    }
  }

  return result;
}

/**
 * Joins compact `{ localityId: count }` snapshot data with local `AUSTRALIAN_LOCATIONS`
 * so coordinates, suburb names, and postcodes cost 0 Firestore reads.
 */
export function mapSnapshotToDashboard(snapshot: MapSnapshotDocument): {
  aggregates: LocalityAggregate[];
  stats: NationalStats;
} {
  const aggregates: LocalityAggregate[] = [];
  const computedStateBreakdown: Record<AustralianState, number> = {
    NSW: 0,
    VIC: 0,
    QLD: 0,
    WA: 0,
    SA: 0,
    TAS: 0,
    ACT: 0,
    NT: 0,
  };

  let computedTotalDeeds = 0;

  for (const [localityId, rawCount] of Object.entries(snapshot.countsByLocality ?? {})) {
    const count = Number(rawCount);
    if (!Number.isFinite(count) || count <= 0) continue;
    const loc = getLocationById(localityId);
    if (!loc) continue;
    const categories = sanitizeLocalityCategories(snapshot.categoriesByLocality?.[localityId]);

    aggregates.push({
      localityId: loc.id,
      suburb: loc.suburb,
      postcode: loc.postcode,
      state: loc.state,
      lat: loc.lat,
      lng: loc.lng,
      count,
      ...(categories ? { categories } : {}),
      lastUpdated: snapshot.updatedAt || '',
      isDemo: false,
    });
    computedTotalDeeds += count;
    computedStateBreakdown[loc.state] += count;
  }

  aggregates.sort((a, b) => b.count - a.count);

  const stateBreakdown = { ...computedStateBreakdown };
  for (const st of Object.keys(stateBreakdown) as AustralianState[]) {
    const snapStateCount = Number(snapshot.stateBreakdown?.[st]);
    if (Number.isFinite(snapStateCount) && snapStateCount > 0) {
      stateBreakdown[st] = Math.max(computedStateBreakdown[st], snapStateCount);
    }
  }

  const snapTotal = Number(snapshot.totalDeeds);
  const totalDeeds = Math.max(
    computedTotalDeeds,
    Number.isFinite(snapTotal) && snapTotal > 0 ? snapTotal : 0
  );

  const snapCommunities = Number(snapshot.communitiesIlluminated);
  const communitiesIlluminated = Math.max(
    aggregates.length,
    Number.isFinite(snapCommunities) && snapCommunities > 0 ? snapCommunities : 0
  );

  const computedStatesParticipating = (Object.keys(stateBreakdown) as AustralianState[]).filter(
    (st) => stateBreakdown[st] > 0
  ).length;
  const snapStates = Number(snapshot.statesParticipating);
  const statesParticipating = Math.max(
    computedStatesParticipating,
    Number.isFinite(snapStates) && snapStates > 0 ? snapStates : 0
  );

  return {
    aggregates,
    stats: {
      totalDeeds,
      communitiesIlluminated,
      statesParticipating,
      stateBreakdown,
    },
  };
}

export function firestoreDocUrl(config: FirebaseRuntimeConfig, path: string): string {
  const origin = config.firestoreEmulatorHost
    ? `http://${config.firestoreEmulatorHost}`
    : 'https://firestore.googleapis.com';
  return `${origin}/v1/projects/${encodeURIComponent(config.projectId)}/databases/(default)/documents/${path}?key=${encodeURIComponent(config.apiKey)}`;
}

function buildHeaders(appCheckToken?: string): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (appCheckToken) {
    headers['X-Firebase-AppCheck'] = appCheckToken;
  }
  return headers;
}

export async function fetchMapSnapshot(
  config: FirebaseRuntimeConfig,
  campaignYear: number,
  options?: { forceRefresh?: boolean; ttlMs?: number; appCheckToken?: string }
): Promise<MapSnapshotDocument | null> {
  const cacheKey = `gdd-snapshot-map-${campaignYear}`;
  const ttlMs = options?.ttlMs ?? MAP_CACHE_TTL_MS;
  if (!options?.forceRefresh) {
    const cached = getCachedSnapshot<MapSnapshotDocument>(cacheKey, ttlMs);
    if (cached) return cached;
  }

  const res = await fetch(firestoreDocUrl(config, `publicSnapshots/map-${campaignYear}`), {
    headers: buildHeaders(options?.appCheckToken),
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Failed to fetch map snapshot (${res.status})`);
  }
  const raw = (await res.json()) as { fields?: Record<string, FirestoreValue> };
  const doc = decodeFirestoreDocument<MapSnapshotDocument>(raw);
  setCachedSnapshot(cacheKey, doc);
  return doc;
}

export async function fetchSiteContentSnapshot(
  config: FirebaseRuntimeConfig,
  options?: { forceRefresh?: boolean; ttlMs?: number; appCheckToken?: string }
): Promise<SiteContentSnapshotDocument | null> {
  const cacheKey = 'gdd-snapshot-site-content';
  const ttlMs = options?.ttlMs ?? SITE_CONTENT_CACHE_TTL_MS;
  if (!options?.forceRefresh) {
    const cached = getCachedSnapshot<SiteContentSnapshotDocument>(cacheKey, ttlMs);
    if (cached) return cached;
  }

  const res = await fetch(firestoreDocUrl(config, 'publicSnapshots/site-content'), {
    headers: buildHeaders(options?.appCheckToken),
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Failed to fetch site content snapshot (${res.status})`);
  }
  const raw = (await res.json()) as { fields?: Record<string, FirestoreValue> };
  const doc = decodeFirestoreDocument<SiteContentSnapshotDocument>(raw);
  setCachedSnapshot(cacheKey, doc);
  return doc;
}

export async function createGoodDeedDocument(
  config: FirebaseRuntimeConfig,
  submission: Omit<GoodDeedSubmission, 'id' | 'suburb' | 'lat' | 'lng' | 'isDemo'>,
  appCheckToken?: string
): Promise<void> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(submission)) {
    if (v !== undefined) {
      fields[k] = encodeFirestoreValue(v);
    }
  }
  const res = await fetch(firestoreDocUrl(config, 'goodDeeds'), {
    method: 'POST',
    headers: buildHeaders(appCheckToken),
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    throw new Error(`Failed to submit good deed (${res.status})`);
  }
}

export async function createContactEnquiryDocument(
  config: FirebaseRuntimeConfig,
  enquiry: Omit<ContactEnquiry, 'id'>,
  appCheckToken?: string
): Promise<void> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(enquiry)) {
    if (v !== undefined) {
      fields[k] = encodeFirestoreValue(v);
    }
  }
  const res = await fetch(firestoreDocUrl(config, 'contactEnquiries'), {
    method: 'POST',
    headers: buildHeaders(appCheckToken),
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    throw new Error(`Failed to submit contact enquiry (${res.status})`);
  }
}

export async function publishSiteContentSnapshot(
  config: FirebaseRuntimeConfig,
  idToken: string,
  snapshot: SiteContentSnapshotDocument
): Promise<void> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(snapshot)) {
    if (v !== undefined) {
      fields[k] = encodeFirestoreValue(v);
    }
  }
  const res = await fetch(firestoreDocUrl(config, 'publicSnapshots/site-content'), {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    throw new Error(`Failed to publish site content snapshot (${res.status})`);
  }
  clearCachedSnapshot('gdd-snapshot-site-content');
}

export async function fetchAdminDraftsSnapshot(
  config: FirebaseRuntimeConfig,
  idToken: string
): Promise<SiteContentSnapshotDocument | null> {
  const res = await fetch(firestoreDocUrl(config, 'campaignSettings/admin-drafts'), {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Failed to fetch admin drafts snapshot (${res.status})`);
  }
  const raw = (await res.json()) as { fields?: Record<string, FirestoreValue> };
  return decodeFirestoreDocument<SiteContentSnapshotDocument>(raw);
}

export async function saveAdminDraftsSnapshot(
  config: FirebaseRuntimeConfig,
  idToken: string,
  snapshot: SiteContentSnapshotDocument
): Promise<void> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(snapshot)) {
    if (v !== undefined) {
      fields[k] = encodeFirestoreValue(v);
    }
  }
  const res = await fetch(firestoreDocUrl(config, 'campaignSettings/admin-drafts'), {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    throw new Error(`Failed to save admin drafts snapshot (${res.status})`);
  }
}

export function firestoreRunQueryUrl(config: FirebaseRuntimeConfig): string {
  const origin = config.firestoreEmulatorHost
    ? `http://${config.firestoreEmulatorHost}`
    : 'https://firestore.googleapis.com';
  return `${origin}/v1/projects/${encodeURIComponent(config.projectId)}/databases/(default)/documents:runQuery?key=${encodeURIComponent(config.apiKey)}`;
}

function extractDocId(name: string | undefined): string {
  if (!name) return '';
  const parts = name.split('/');
  return parts[parts.length - 1] ?? '';
}

export async function fetchAdminGoodDeeds(
  config: FirebaseRuntimeConfig,
  idToken: string,
  limit = 100
): Promise<GoodDeedSubmission[]> {
  const res = await fetch(firestoreRunQueryUrl(config), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'goodDeeds' }],
        orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }],
        limit,
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch goodDeeds (${res.status})`);
  }
  const rows = (await res.json()) as Array<{
    document?: { name?: string; fields?: Record<string, FirestoreValue> };
  }>;

  return rows
    .filter((row) => Boolean(row.document?.fields))
    .map((row) => {
      const data = decodeFirestoreDocument<
        Omit<GoodDeedSubmission, 'id' | 'suburb' | 'lat' | 'lng' | 'isDemo'>
      >(row.document!);
      const loc = getLocationById(data.localityId);
      return {
        ...data,
        id: extractDocId(row.document?.name),
        suburb: loc?.suburb ?? data.localityId,
        lat: loc?.lat ?? -25.2744,
        lng: loc?.lng ?? 133.7751,
        isDemo: false,
      };
    });
}

export async function updateGoodDeedModerationInFirestore(
  config: FirebaseRuntimeConfig,
  idToken: string,
  id: string,
  moderationStatus: ModerationStatus
): Promise<void> {
  const url = `${firestoreDocUrl(config, `goodDeeds/${encodeURIComponent(id)}`)}&updateMask.fieldPaths=moderationStatus`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      fields: {
        moderationStatus: encodeFirestoreValue(moderationStatus),
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`Failed to update moderation status (${res.status})`);
  }
}

export async function deleteGoodDeedInFirestore(
  config: FirebaseRuntimeConfig,
  idToken: string,
  id: string
): Promise<void> {
  const url = firestoreDocUrl(config, `goodDeeds/${encodeURIComponent(id)}`);
  const res = await fetch(url, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });
  if (!res.ok && res.status !== 404) {
    throw new Error(`Failed to delete good deed (${res.status})`);
  }
}

export async function fetchAdminEnquiries(
  config: FirebaseRuntimeConfig,
  idToken: string,
  limit = 100
): Promise<ContactEnquiry[]> {
  const res = await fetch(firestoreRunQueryUrl(config), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'contactEnquiries' }],
        orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }],
        limit,
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch contactEnquiries (${res.status})`);
  }
  const rows = (await res.json()) as Array<{
    document?: { name?: string; fields?: Record<string, FirestoreValue> };
  }>;

  return rows
    .filter((row) => Boolean(row.document?.fields))
    .map((row) => {
      const data = decodeFirestoreDocument<Omit<ContactEnquiry, 'id'>>(row.document!);
      return {
        ...data,
        id: extractDocId(row.document?.name),
        done: data.done === true,
      };
    });
}

export async function updateEnquiryDoneInFirestore(
  config: FirebaseRuntimeConfig,
  idToken: string,
  id: string,
  done: boolean
): Promise<void> {
  const url = `${firestoreDocUrl(config, `contactEnquiries/${encodeURIComponent(id)}`)}&updateMask.fieldPaths=done`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      fields: {
        done: encodeFirestoreValue(done),
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`Failed to update enquiry status (${res.status})`);
  }
}

export async function deleteEnquiryInFirestore(
  config: FirebaseRuntimeConfig,
  idToken: string,
  id: string
): Promise<void> {
  const url = firestoreDocUrl(config, `contactEnquiries/${encodeURIComponent(id)}`);
  const res = await fetch(url, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });
  if (!res.ok && res.status !== 404) {
    throw new Error(`Failed to delete enquiry (${res.status})`);
  }
}
