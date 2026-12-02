import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';
import { AUSTRALIA_STATE_SHAPES, projectLatLng } from '../src/data/australiaMapPaths.ts';
import { AUSTRALIAN_LOCATIONS, AUSTRALIAN_STATES, resolveLocation, searchLocations } from '../src/data/australianLocations.ts';
import {
  buildDashboardData,
  isSafeHttpUrl,
  loadStoreState,
  resetStoreState,
  STORAGE_KEY,
  submitEnquiryToStore,
  submitGoodDeedToStore,
  updateSubmissionModeration,
} from '../src/services/campaignRepository.ts';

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

test('AUSTRALIAN_LOCATIONS covers all 8 states/territories with 82 localities', () => {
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

test('projectLatLng maps all 82 localities inside 800x680 viewBox and shapes cover all 8 states including TAS', () => {
  for (const loc of AUSTRALIAN_LOCATIONS) {
    const { x, y } = projectLatLng(loc.lat, loc.lng);
    assert.ok(x >= 0 && x <= 800, `x out of bounds for ${loc.suburb}: ${x}`);
    assert.ok(y >= 0 && y <= 680, `y out of bounds for ${loc.suburb}: ${y}`);
  }
  const shapeCodes = new Set(AUSTRALIA_STATE_SHAPES.map((s) => s.code));
  assert.equal(shapeCodes.size, 8);
  assert.ok(shapeCodes.has('TAS'));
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

  assert.equal(subRes.submission.moderationStatus, 'pending');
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

test('submitEnquiryToStore validates email, consent, honeypot, and websiteUrl', async () => {
  const initial = loadStoreState();

  const badEmail = await submitEnquiryToStore(initial, {
    fullName: 'Alex Citizen',
    email: 'invalid@',
    category: 'General enquiry',
    message: 'Hello',
    consentAccepted: true,
  });
  assert.equal(badEmail.ok, false);

  const badUrl = await submitEnquiryToStore(initial, {
    fullName: 'Alex Citizen',
    email: 'alex@example.org.au',
    category: 'Supporting organisation',
    message: 'We would like to support.',
    websiteUrl: 'javascript:alert(1)',
    consentAccepted: true,
  });
  assert.equal(badUrl.ok, false);

  const botEnquiry = await submitEnquiryToStore(initial, {
    fullName: 'Alex Citizen',
    email: 'alex@example.org.au',
    category: 'General enquiry',
    message: 'Hello',
    consentAccepted: true,
    honeypot: 'filled',
  });
  assert.equal(botEnquiry.ok, false);

  const valid = await submitEnquiryToStore(initial, {
    fullName: 'Alex Citizen',
    email: 'alex@example.org.au',
    category: 'Supporting organisation',
    message: 'We would like to support.',
    websiteUrl: 'https://community.org.au',
    consentAccepted: true,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.nextState.enquiries.length, 1);
  }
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
  assert.equal(isSafeHttpUrl('https://gooddeedday.org.au'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
});
