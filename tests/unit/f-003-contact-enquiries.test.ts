import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';
import {
  isSafeHttpUrl,
  loadStoreState,
  submitEnquiryToStore,
  submitGoodDeedToStore,
} from '../../src/services/campaignRepository.ts';
import { containsProfanity, PROFANITY_ERROR_MESSAGE } from '../../src/services/profanityFilter.ts';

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
  assert.equal(isSafeHttpUrl('https://gooddeedday.org.au'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
});

test('containsProfanity detects all 6 safety categories while allowing benign text', () => {
  // 1. Swearing & obfuscation
  assert.equal(containsProfanity('This is shit'), true);
  assert.equal(containsProfanity('What the FUCK'), true);
  assert.equal(containsProfanity('sh1t happens'), true);
  assert.equal(containsProfanity('fuuuuck this'), true);
  assert.equal(containsProfanity('f*ck off'), true);
  assert.equal(containsProfanity('f u c k'), true);
  assert.equal(containsProfanity('s.h.i.t'), true);

  // 2. Violence & threats
  assert.equal(containsProfanity('I will bomb the building'), true);
  assert.equal(containsProfanity('go kill yourself'), true);
  assert.equal(containsProfanity('death to them'), true);

  // 3. Sexualised content
  assert.equal(containsProfanity('send nudes'), true);
  assert.equal(containsProfanity('watch pornography'), true);

  // 4. Racial / religious / homophobic slurs
  assert.equal(containsProfanity('nazi scum'), true);
  assert.equal(containsProfanity('stupid faggot'), true);

  // 5. Hate speech & discrimination
  assert.equal(containsProfanity('go back to where you came from'), true);
  assert.equal(containsProfanity('white supremacy forever'), true);

  // 6. Abuse & self-harm
  assert.equal(containsProfanity('you are subhuman'), true);
  assert.equal(containsProfanity('kys loser'), true);

  // Benign Australian suburbs, remembrance & campaign words
  assert.equal(containsProfanity('Dickson ACT 2602'), false);
  assert.equal(containsProfanity('Cockatoo VIC 3781'), false);
  assert.equal(containsProfanity('Compassion, classic kindness, and assistance'), false);
  assert.equal(containsProfanity('Hello from Shellharbour, bless our tithe group'), false);
  assert.equal(containsProfanity('Analytics and assistance at the canal'), false);
  assert.equal(containsProfanity('In remembrance of the Bondi tragedy, we stand for peace and unity'), false);
  assert.equal(containsProfanity('Overcome hatred and division with compassion and kindness'), false);
  assert.equal(containsProfanity('Helped a neighbour with groceries'), false);
});

test('submitGoodDeedToStore and submitEnquiryToStore reject profane custom text', async () => {
  const initial = loadStoreState();

  const profaneDeed = await submitGoodDeedToStore(initial, {
    locationInput: 'Bondi Beach 2026',
    category: 'Kindness',
    description: 'Some f*ckwit ruined it',
  });
  assert.equal(profaneDeed.ok, false);
  if (!profaneDeed.ok) {
    assert.equal(profaneDeed.error, PROFANITY_ERROR_MESSAGE);
  }

  const profaneEnquiry = await submitEnquiryToStore(initial, {
    fullName: 'Alex Citizen',
    email: 'alex@example.org.au',
    category: 'Statement of Support',
    message: 'Supporting the campaign',
    statementText: 'This is total bullshit',
    consentAccepted: true,
  });
  assert.equal(profaneEnquiry.ok, false);
  if (!profaneEnquiry.ok) {
    assert.equal(profaneEnquiry.error, PROFANITY_ERROR_MESSAGE);
  }
});
