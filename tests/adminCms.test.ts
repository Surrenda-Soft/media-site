import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';
import {
  addMediaCoverageToStore,
  addMediaReleaseToStore,
  addOrganisationToStore,
  addResourceToStore,
  addStatementToStore,
  deleteMediaCoverageFromStore,
  deleteMediaReleaseFromStore,
  deleteOrganisationFromStore,
  deleteResourceFromStore,
  deleteStatementFromStore,
  loadStoreState,
  setMediaCoverageStatusInStore,
  setMediaReleaseStatusInStore,
  setOrganisationStatusInStore,
  setResourceStatusInStore,
  setStatementStatusInStore,
} from '../src/services/campaignRepository.ts';
import { isSafeImageSrc, toEmbedVideoUrl, validateUploadFile } from '../src/services/mediaUpload.ts';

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

test('toEmbedVideoUrl converts YouTube and Vimeo links and rejects unsafe URLs', () => {
  assert.equal(
    toEmbedVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'
  );
  assert.equal(
    toEmbedVideoUrl('https://youtu.be/dQw4w9WgXcQ'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'
  );
  assert.equal(
    toEmbedVideoUrl('https://vimeo.com/123456789'),
    'https://player.vimeo.com/video/123456789'
  );
  assert.equal(toEmbedVideoUrl('javascript:alert(1)'), null);
  assert.equal(toEmbedVideoUrl('https://example.com/video.mp4'), null);
});

test('isSafeImageSrc allows safe URLs and image data URIs, rejects unsafe protocols', () => {
  assert.equal(isSafeImageSrc('https://cdn.example.org.au/logo.png'), true);
  assert.equal(isSafeImageSrc('/assets/logos/good-deed-day-horizontal.svg'), true);
  assert.equal(isSafeImageSrc('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isSafeImageSrc('data:text/html;base64,PHNjcmlwdD4='), false);
  assert.equal(isSafeImageSrc('javascript:alert(1)'), false);
});

test('validateUploadFile enforces MIME types and size limits', () => {
  assert.deepEqual(validateUploadFile({ name: 'logo.png', type: 'image/png', size: 1024 }), {
    ok: true,
    kind: 'image',
  });
  assert.deepEqual(validateUploadFile({ name: 'kit.pdf', type: 'application/pdf', size: 2048 }), {
    ok: true,
    kind: 'pdf',
  });
  assert.equal(validateUploadFile({ name: 'script.exe', type: 'application/x-msdownload', size: 512 }).ok, false);
  assert.equal(validateUploadFile({ name: 'huge.png', type: 'image/png', size: 6 * 1024 * 1024 }).ok, false);
  assert.equal(validateUploadFile({ name: 'huge.pdf', type: 'application/pdf', size: 11 * 1024 * 1024 }).ok, false);
});

test('CMS repository helpers add, toggle status, and delete across all 5 content collections', () => {
  let state = loadStoreState();

  // Statements
  state = addStatementToStore(state, {
    fullName: 'Dr Jane Smith',
    position: 'Director',
    organisation: 'Unity AU',
    statement: 'Stand together.',
    status: 'published',
  });
  assert.equal(state.statements.length, 1);
  state = setStatementStatusInStore(state, state.statements[0].id, 'draft');
  assert.equal(state.statements[0].status, 'draft');
  state = deleteStatementFromStore(state, state.statements[0].id);
  assert.equal(state.statements.length, 0);

  // Organisations
  state = addOrganisationToStore(state, {
    name: 'Community Care',
    category: 'Charity',
    status: 'published',
  });
  assert.equal(state.organisations.length, 1);
  state = setOrganisationStatusInStore(state, state.organisations[0].id, 'draft');
  assert.equal(state.organisations[0].status, 'draft');
  state = deleteOrganisationFromStore(state, state.organisations[0].id);
  assert.equal(state.organisations.length, 0);

  // Media Releases
  const baseReleases = state.mediaReleases.length;
  state = addMediaReleaseToStore(state, {
    title: 'National Launch Update',
    summary: 'Summary text',
    fullContent: 'Full content',
    publishedAt: '2026-12-03',
    status: 'published',
  });
  assert.equal(state.mediaReleases.length, baseReleases + 1);
  state = setMediaReleaseStatusInStore(state, state.mediaReleases[0].id, 'draft');
  assert.equal(state.mediaReleases[0].status, 'draft');
  state = deleteMediaReleaseFromStore(state, state.mediaReleases[0].id);
  assert.equal(state.mediaReleases.length, baseReleases);

  // Media Coverage
  state = addMediaCoverageToStore(state, {
    title: 'Morning Interview',
    organisation: 'ABC',
    publishedAt: '2026-12-03',
    mediaType: 'Television',
    externalUrl: 'https://abc.net.au/example',
    status: 'published',
  });
  assert.equal(state.mediaCoverage.length, 1);
  state = setMediaCoverageStatusInStore(state, state.mediaCoverage[0].id, 'draft');
  assert.equal(state.mediaCoverage[0].status, 'draft');
  state = deleteMediaCoverageFromStore(state, state.mediaCoverage[0].id);
  assert.equal(state.mediaCoverage.length, 0);

  // Resources
  const baseResources = state.resources.length;
  state = addResourceToStore(state, {
    title: 'Campaign Video',
    category: 'Videos',
    description: 'Intro video',
    fileFormat: 'Video',
    downloadUrl: 'https://youtu.be/dQw4w9WgXcQ',
    status: 'published',
  });
  assert.equal(state.resources.length, baseResources + 1);
  state = setResourceStatusInStore(state, state.resources[0].id, 'draft');
  assert.equal(state.resources[0].status, 'draft');
  state = deleteResourceFromStore(state, state.resources[0].id);
  assert.equal(state.resources.length, baseResources);
});
