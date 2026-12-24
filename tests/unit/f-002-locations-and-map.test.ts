import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test, { beforeEach } from 'node:test';
import { AUSTRALIA_STATE_SHAPES, projectLatLng } from '../../src/data/australiaMapPaths.ts';
import {
  AUSTRALIAN_LOCATIONS,
  AUSTRALIAN_STATES,
  registerLocations,
  resolveLocation,
  searchLocations,
  type LocationTuple,
} from '../../src/data/australianLocations.ts';
import {
  buildDashboardData,
  loadStoreState,
  resetStoreState,
  STORAGE_KEY,
  submitGoodDeedToStore,
  updateSubmissionModeration,
} from '../../src/services/campaignRepository.ts';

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

test('AUSTRALIAN_LOCATIONS covers all 8 states/territories with 82 starter localities', () => {
  assert.equal(AUSTRALIAN_LOCATIONS.length, 82);
  const statesPresent = new Set(AUSTRALIAN_LOCATIONS.map((loc) => loc.state));
  for (const st of AUSTRALIAN_STATES) {
    assert.ok(statesPresent.has(st.code), `Expected state ${st.code} in AUSTRALIAN_LOCATIONS`);
  }
});

test('searchLocations matches suburb, postcode, formatted label, and state filter', () => {
  const bySuburb = searchLocations('Bondi');
  assert.ok(bySuburb.some((loc) => loc.id === 'nsw-2026-bondi'));

  const byPostcode = searchLocations('7000');
  assert.ok(byPostcode.some((loc) => loc.id === 'tas-7000-hobart'));

  const byFormatted = searchLocations('Melbourne, VIC 3000');
  assert.equal(byFormatted.length, 1);
  assert.equal(byFormatted[0].id, 'vic-3000-melbourne');

  const filtered = searchLocations('', 'TAS');
  assert.ok(filtered.length > 0);
  assert.ok(filtered.every((loc) => loc.state === 'TAS'));
});

test('resolveLocation resolves exact formats, postcodes, and rejects invalid inputs', () => {
  const r1 = resolveLocation('Bondi Beach, NSW 2026');
  assert.equal(r1.ok, true);
  if (r1.ok) assert.equal(r1.location.id, 'nsw-2026-bondi');

  const r2 = resolveLocation('Bondi Beach 2026');
  assert.equal(r2.ok, true);
  if (r2.ok) assert.equal(r2.location.id, 'nsw-2026-bondi');

  const r3 = resolveLocation('Bondi Beach (2026)');
  assert.equal(r3.ok, true);
  if (r3.ok) assert.equal(r3.location.id, 'nsw-2026-bondi');

  const r4 = resolveLocation('6000', 'WA');
  assert.equal(r4.ok, true);
  if (r4.ok) assert.equal(r4.location.id, 'wa-6000-perth');

  const rInvalid = resolveLocation('Atlantis 9999');
  assert.equal(rInvalid.ok, false);
});

test('projectLatLng maps all 82 starter localities inside 800x680 viewBox and shapes cover all 8 states including TAS', () => {
  for (const loc of AUSTRALIAN_LOCATIONS) {
    const { x, y } = projectLatLng(loc.lat, loc.lng);
    assert.ok(x >= 0 && x <= 800, `x out of bounds for ${loc.suburb}: ${x}`);
    assert.ok(y >= 0 && y <= 680, `y out of bounds for ${loc.suburb}: ${y}`);
  }
  const shapeCodes = new Set(AUSTRALIA_STATE_SHAPES.map((s) => s.code));
  assert.equal(shapeCodes.size, 8);
  assert.ok(shapeCodes.has('TAS'));
});

test('full Australian postcodes JSON loads >10,000 localities across all 8 states and supports disambiguation', () => {
  const raw = fs.readFileSync(path.resolve('public/data/au-locations.json'), 'utf8');
  const tuples = JSON.parse(raw) as LocationTuple[];
  assert.ok(tuples.length > 10000, `Expected >10,000 localities, got ${tuples.length}`);

  const totalLoaded = registerLocations(
    tuples.map(([id, suburb, postcode, state, lat, lng]) => ({ id, suburb, postcode, state, lat, lng }))
  );
  assert.ok(totalLoaded > 10000);

  for (const pc of ['2060', '3141', '4064', '7004']) {
    const res = resolveLocation(pc);
    assert.equal(res.ok, true, `Expected postcode ${pc} to resolve`);
  }

  const ambiguous = resolveLocation('Richmond');
  assert.equal(ambiguous.ok, false);
  const disambiguated = resolveLocation('Richmond', 'VIC');
  assert.equal(disambiguated.ok, true);
  if (disambiguated.ok) {
    assert.equal(disambiguated.location.state, 'VIC');
    assert.equal(disambiguated.location.postcode, '3121');
  }

  for (const [, , , , lat, lng] of tuples) {
    const { x, y } = projectLatLng(lat, lng);
    assert.ok(x >= 0 && x <= 800, `x out of bounds: ${x}`);
    assert.ok(y >= 0 && y <= 680, `y out of bounds: ${y}`);
  }
});

test('buildDashboardData separates Demo Mode vs Clean Slate and excludes hidden submissions', async () => {
  const initial = loadStoreState();
  const demoDash = buildDashboardData(initial);
  assert.ok(demoDash.stats.totalDeeds > 0);
  assert.equal(demoDash.stats.statesParticipating, 8);

  const cleanDash = buildDashboardData({ ...initial, demoMode: false });
  assert.equal(cleanDash.stats.totalDeeds, 0);
  assert.equal(cleanDash.stats.communitiesIlluminated, 0);
  assert.equal(cleanDash.stats.statesParticipating, 0);

  const subRes = await submitGoodDeedToStore(
    { ...initial, demoMode: false },
    { locationInput: 'Hobart 7000', category: 'Kindness', description: 'Helped a neighbour' }
  );
  assert.equal(subRes.ok, true);
  if (!subRes.ok) return;

  assert.equal(subRes.submission.moderationStatus, 'approved');
  const afterSubmit = buildDashboardData(subRes.nextState);
  assert.equal(afterSubmit.stats.totalDeeds, 1);
  assert.equal(afterSubmit.stats.communitiesIlluminated, 1);

  const hiddenState = updateSubmissionModeration(subRes.nextState, subRes.submission.id, 'hidden');
  const afterHide = buildDashboardData(hiddenState);
  assert.equal(afterHide.stats.totalDeeds, 0);
  assert.equal(afterHide.stats.communitiesIlluminated, 0);
});

test('submitGoodDeedToStore blocks honeypot and enforces rate limit', async () => {
  const initial = loadStoreState();

  const botRes = await submitGoodDeedToStore(initial, {
    locationInput: 'Sydney 2000',
    category: 'Kindness',
    honeypot: 'http://spam.example',
  });
  assert.equal(botRes.ok, false);

  const first = await submitGoodDeedToStore(initial, {
    locationInput: 'Sydney 2000',
    category: 'Compassion',
  });
  assert.equal(first.ok, true);
  if (!first.ok) return;
  assert.equal(first.submission.moderationStatus, 'approved');

  const tooFast = await submitGoodDeedToStore(first.nextState, {
    locationInput: 'Melbourne 3000',
    category: 'Generosity',
  });
  assert.equal(tooFast.ok, false);
});

test('loadStoreState handles corrupt or partial JSON safely and resetStoreState clears storage', () => {
  memoryStorage.set(STORAGE_KEY, '{not-valid-json');
  const recovered = loadStoreState();
  assert.equal(recovered.demoMode, true);
  assert.ok(recovered.mediaReleases.length >= 2);

  memoryStorage.set(
    STORAGE_KEY,
    JSON.stringify({
      demoMode: 'not-a-boolean',
      userSubmissions: 'bad-type',
      settings: { socialLinks: { facebook: 'https://facebook.com/gooddeedday' } },
    })
  );
  const partial = loadStoreState();
  assert.equal(partial.demoMode, true);
  assert.deepEqual(partial.userSubmissions, []);
  assert.equal(partial.settings.socialLinks.facebook, 'https://facebook.com/gooddeedday');
  assert.equal(partial.settings.socialLinks.instagram, '');

  const reset = resetStoreState();
  assert.equal(reset.demoMode, true);
  assert.equal(memoryStorage.get(STORAGE_KEY), undefined);
});

test('buildDashboardData retains categories beyond 25 submissions and keeps pure demo seeds without categories', () => {
  const initial = loadStoreState();
  const demoOnly = buildDashboardData({ ...initial, demoMode: true, userSubmissions: [] });
  assert.ok(demoOnly.aggregates.length > 0);
  assert.ok(demoOnly.aggregates.every((a) => a.categories === undefined));

  const fremantle = AUSTRALIAN_LOCATIONS.find((l) => l.id === 'wa-6160-fremantle')!;
  const bondi = AUSTRALIAN_LOCATIONS.find((l) => l.id === 'nsw-2026-bondi')!;
  const submissions = [
    ...Array.from({ length: 26 }, (_, i) => ({
      id: `gd-new-${i}`,
      campaignYear: 2026,
      createdAt: `2026-12-24T00:${String(i).padStart(2, '0')}:00.000Z`,
      postcode: bondi.postcode,
      localityId: bondi.id,
      suburb: bondi.suburb,
      state: bondi.state,
      lat: bondi.lat,
      lng: bondi.lng,
      category: 'Generosity' as const,
      status: 'recorded' as const,
      moderationStatus: 'approved' as const,
      isDemo: false,
    })),
    {
      id: 'gd-oldest-fremantle',
      campaignYear: 2026,
      createdAt: '2026-12-01T00:00:00.000Z',
      postcode: fremantle.postcode,
      localityId: fremantle.id,
      suburb: fremantle.suburb,
      state: fremantle.state,
      lat: fremantle.lat,
      lng: fremantle.lng,
      category: 'Kindness' as const,
      status: 'recorded' as const,
      moderationStatus: 'approved' as const,
      isDemo: false,
    },
  ];

  const dash = buildDashboardData({ ...initial, demoMode: false, userSubmissions: submissions });
  const aggFremantle = dash.aggregates.find((a) => a.localityId === 'wa-6160-fremantle');
  const aggBondi = dash.aggregates.find((a) => a.localityId === 'nsw-2026-bondi');
  assert.deepEqual(aggFremantle?.categories, { Kindness: 1 });
  assert.deepEqual(aggBondi?.categories, { Generosity: 26 });
});
