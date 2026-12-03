import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';
import { isSafeHttpUrl, loadStoreState, submitEnquiryToStore } from '../../src/services/campaignRepository.ts';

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
