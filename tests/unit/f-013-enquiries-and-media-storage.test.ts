import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test, { afterEach, beforeEach } from 'node:test';
import {
  deleteEnquiryFromStore,
  loadStoreState,
  setEnquiryDoneInStore,
  submitEnquiryToStore,
} from '../../src/services/campaignRepository.ts';
import {
  deleteEnquiryInFirestore,
  fetchAdminEnquiries,
  updateEnquiryDoneInFirestore,
  type FirebaseRuntimeConfig,
} from '../../src/services/firebaseSnapshotAdapter.ts';
import {
  extractManagedStorageObjectPath,
  uploadCmsAsset,
  type CmsAssetFolder,
} from '../../src/services/mediaUpload.ts';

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

const originalFetch = globalThis.fetch;
const originalFileReader = globalThis.FileReader;

const FB_CONFIG: FirebaseRuntimeConfig = {
  apiKey: 'test-api-key',
  projectId: 'test-project',
};

beforeEach(() => {
  memoryStorage.clear();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  globalThis.FileReader = originalFileReader;
});

test('setEnquiryDoneInStore toggles done status and persists to storage', async () => {
  let state = loadStoreState();
  const first = await submitEnquiryToStore(state, {
    fullName: 'First Person',
    email: 'first@example.org.au',
    category: 'General enquiry',
    message: 'First message',
    consentAccepted: true,
  });
  assert.equal(first.ok, true);
  if (!first.ok) return;

  const second = await submitEnquiryToStore(first.nextState, {
    fullName: 'Second Person',
    email: 'second@example.org.au',
    category: 'Media enquiry',
    message: 'Second message',
    consentAccepted: true,
  });
  assert.equal(second.ok, true);
  if (!second.ok) return;

  state = setEnquiryDoneInStore(second.nextState, first.enquiry.id, true);
  const updatedFirst = state.enquiries.find((e) => e.id === first.enquiry.id);
  const untouchedSecond = state.enquiries.find((e) => e.id === second.enquiry.id);
  assert.equal(updatedFirst?.done, true);
  assert.equal(untouchedSecond?.done, undefined);

  const reloaded = loadStoreState();
  assert.equal(reloaded.enquiries.find((e) => e.id === first.enquiry.id)?.done, true);

  state = setEnquiryDoneInStore(state, first.enquiry.id, false);
  assert.equal(state.enquiries.find((e) => e.id === first.enquiry.id)?.done, false);
});

test('deleteEnquiryFromStore removes only the targeted enquiry and persists to storage', async () => {
  let state = loadStoreState();
  const first = await submitEnquiryToStore(state, {
    fullName: 'First Person',
    email: 'first@example.org.au',
    category: 'General enquiry',
    message: 'First message',
    consentAccepted: true,
  });
  assert.equal(first.ok, true);
  if (!first.ok) return;

  const second = await submitEnquiryToStore(first.nextState, {
    fullName: 'Second Person',
    email: 'second@example.org.au',
    category: 'Media enquiry',
    message: 'Second message',
    consentAccepted: true,
  });
  assert.equal(second.ok, true);
  if (!second.ok) return;

  state = deleteEnquiryFromStore(second.nextState, first.enquiry.id);
  assert.equal(state.enquiries.length, 1);
  assert.equal(state.enquiries[0]?.id, second.enquiry.id);

  const reloaded = loadStoreState();
  assert.equal(reloaded.enquiries.length, 1);
  assert.equal(reloaded.enquiries[0]?.id, second.enquiry.id);
});

test('fetchAdminEnquiries decodes done boolean as true only when Firestore booleanValue is true', async () => {
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify([
        {
          document: {
            name: 'projects/test-project/databases/(default)/documents/contactEnquiries/enq-1',
            fields: {
              createdAt: { stringValue: '2026-12-01T10:00:00.000Z' },
              fullName: { stringValue: 'Done Person' },
              email: { stringValue: 'done@example.org.au' },
              category: { stringValue: 'General enquiry' },
              message: { stringValue: 'Done message' },
              consentAccepted: { booleanValue: true },
              done: { booleanValue: true },
            },
          },
        },
        {
          document: {
            name: 'projects/test-project/databases/(default)/documents/contactEnquiries/enq-2',
            fields: {
              createdAt: { stringValue: '2026-12-01T09:00:00.000Z' },
              fullName: { stringValue: 'Pending Person' },
              email: { stringValue: 'pending@example.org.au' },
              category: { stringValue: 'Media enquiry' },
              message: { stringValue: 'Pending message' },
              consentAccepted: { booleanValue: true },
            },
          },
        },
      ]),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )) as typeof fetch;

  const enquiries = await fetchAdminEnquiries(FB_CONFIG, 'admin-token');
  assert.equal(enquiries.length, 2);
  assert.equal(enquiries[0]?.id, 'enq-1');
  assert.equal(enquiries[0]?.done, true);
  assert.equal(enquiries[1]?.id, 'enq-2');
  assert.equal(enquiries[1]?.done, false);
});

test('updateEnquiryDoneInFirestore sends PATCH with updateMask.fieldPaths=done and throws on error', async () => {
  let capturedUrl = '';
  let capturedInit: RequestInit | undefined;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    capturedUrl = String(input);
    capturedInit = init;
    return new Response('{}', { status: 200 });
  }) as typeof fetch;

  await updateEnquiryDoneInFirestore(FB_CONFIG, 'admin-token', 'enq-123', true);

  assert.match(capturedUrl, /\/contactEnquiries\/enq-123\?key=test-api-key&updateMask\.fieldPaths=done$/);
  assert.equal(capturedInit?.method, 'PATCH');
  assert.equal((capturedInit?.headers as Record<string, string>)?.Authorization, 'Bearer admin-token');
  assert.deepEqual(JSON.parse(String(capturedInit?.body)), {
    fields: {
      done: { booleanValue: true },
    },
  });

  globalThis.fetch = (async () => new Response('Forbidden', { status: 403 })) as typeof fetch;
  await assert.rejects(
    () => updateEnquiryDoneInFirestore(FB_CONFIG, 'admin-token', 'enq-123', false),
    /Failed to update enquiry status \(403\)/
  );
});

test('deleteEnquiryInFirestore sends DELETE, tolerates 404, and throws on other errors', async () => {
  let capturedUrl = '';
  let capturedMethod = '';
  let capturedAuth = '';

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    capturedUrl = String(input);
    capturedMethod = init?.method ?? '';
    capturedAuth = (init?.headers as Record<string, string>)?.Authorization ?? '';
    return new Response('', { status: 200 });
  }) as typeof fetch;

  await deleteEnquiryInFirestore(FB_CONFIG, 'admin-token', 'enq-456');
  assert.match(capturedUrl, /\/contactEnquiries\/enq-456\?key=test-api-key$/);
  assert.equal(capturedMethod, 'DELETE');
  assert.equal(capturedAuth, 'Bearer admin-token');

  globalThis.fetch = (async () => new Response('', { status: 404 })) as typeof fetch;
  await deleteEnquiryInFirestore(FB_CONFIG, 'admin-token', 'enq-456');

  globalThis.fetch = (async () => new Response('Server error', { status: 500 })) as typeof fetch;
  await assert.rejects(
    () => deleteEnquiryInFirestore(FB_CONFIG, 'admin-token', 'enq-456'),
    /Failed to delete enquiry \(500\)/
  );
});

test('storage.rules allows media-releases under /cms/{folder}/{fileName} for read and write', () => {
  const rulesPath = path.resolve(process.cwd(), 'storage.rules');
  const rules = fs.readFileSync(rulesPath, 'utf8');

  assert.match(
    rules,
    /allow read:\s*if folder in \['logos',\s*'photos',\s*'resources',\s*'media-releases'\];/
  );
  assert.match(
    rules,
    /allow write:\s*if folder in \['logos',\s*'photos',\s*'resources',\s*'media-releases'\]/
  );
});

test('mediaUpload.ts supports media-releases in CmsAssetFolder, uploadCmsAsset, and managed storage paths', async () => {
  const folder: CmsAssetFolder = 'media-releases';
  assert.equal(folder, 'media-releases');

  const extracted = extractManagedStorageObjectPath(
    'https://firebasestorage.googleapis.com/v0/b/test-bucket/o/cms%2Fmedia-releases%2Frelease.pdf?alt=media',
    'test-bucket'
  );
  assert.equal(extracted, 'cms/media-releases/release.pdf');

  class MockFileReader {
    result: string | ArrayBuffer | null = null;
    onload: ((this: FileReader, ev: ProgressEvent<FileReader>) => unknown) | null = null;
    onerror: ((this: FileReader, ev: ProgressEvent<FileReader>) => unknown) | null = null;
    readAsDataURL() {
      this.result = 'data:application/pdf;base64,JVBERi0xLjQ=';
      this.onload?.call(this as unknown as FileReader, {} as ProgressEvent<FileReader>);
    }
  }
  globalThis.FileReader = MockFileReader as unknown as typeof FileReader;

  const pdfFile = new File(['%PDF-1.4'], 'media-release.pdf', { type: 'application/pdf' });
  const result = await uploadCmsAsset(pdfFile, folder, null);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.fileFormat, 'PDF');
    assert.match(result.url, /^data:application\/pdf;base64,/);
  }
});
