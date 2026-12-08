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
  deleteSubmissionFromStore,
  loadStoreState,
  saveStoreState,
  setMediaCoverageStatusInStore,
  setMediaReleaseStatusInStore,
  setOrganisationStatusInStore,
  setResourceStatusInStore,
  setStatementStatusInStore,
  updateMediaCoverageInStore,
  updateMediaReleaseInStore,
  updateOrganisationInStore,
  updateResourceInStore,
  updateStatementInStore,
} from '../../src/services/campaignRepository.ts';
import {
  getVideoThumbnailUrl,
  isPortraitVideoUrl,
  isSafeImageSrc,
  toEmbedVideoUrl,
  validateUploadFile,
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

beforeEach(() => {
  memoryStorage.clear();
});

test('toEmbedVideoUrl converts YouTube and Vimeo links and rejects unsafe URLs', () => {
  assert.equal(
    toEmbedVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0'
  );
  assert.equal(
    toEmbedVideoUrl('https://youtu.be/dQw4w9WgXcQ'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0'
  );
  assert.equal(
    toEmbedVideoUrl('https://www.youtube.com/shorts/5T2wWJ6v12k'),
    'https://www.youtube-nocookie.com/embed/5T2wWJ6v12k?rel=0'
  );
  assert.equal(
    toEmbedVideoUrl('https://vimeo.com/123456789'),
    'https://player.vimeo.com/video/123456789'
  );
  assert.equal(toEmbedVideoUrl('javascript:alert(1)'), null);
  assert.equal(toEmbedVideoUrl('https://example.com/video.mp4'), null);
});

test('isPortraitVideoUrl detects YouTube Shorts and excludes landscape/invalid URLs', () => {
  assert.equal(isPortraitVideoUrl('https://www.youtube.com/shorts/5T2wWJ6v12k'), true);
  assert.equal(isPortraitVideoUrl('https://m.youtube.com/shorts/5T2wWJ6v12k'), true);
  assert.equal(isPortraitVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), false);
  assert.equal(isPortraitVideoUrl('https://youtu.be/dQw4w9WgXcQ'), false);
  assert.equal(isPortraitVideoUrl('https://vimeo.com/123456789'), false);
  assert.equal(isPortraitVideoUrl('https://www.youtube.com/shorts/'), false);
  assert.equal(isPortraitVideoUrl('javascript:alert(1)'), false);
});

test('getVideoThumbnailUrl derives YouTube and Vimeo thumbnails and rejects unsafe URLs', () => {
  assert.equal(
    getVideoThumbnailUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg'
  );
  assert.equal(
    getVideoThumbnailUrl('https://youtu.be/dQw4w9WgXcQ'),
    'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg'
  );
  assert.equal(
    getVideoThumbnailUrl('https://youtube.com/shorts/abc123XYZ'),
    'https://img.youtube.com/vi/abc123XYZ/hqdefault.jpg'
  );
  assert.equal(
    getVideoThumbnailUrl('https://vimeo.com/123456789'),
    'https://vumbnail.com/123456789.jpg'
  );
  assert.equal(getVideoThumbnailUrl('javascript:alert(1)'), null);
  assert.equal(getVideoThumbnailUrl('https://example.com/video.mp4'), null);
});

test('isSafeImageSrc allows safe URLs and image data URIs, rejects unsafe protocols', () => {
  assert.equal(isSafeImageSrc('https://cdn.example.org.au/logo.png'), true);
  assert.equal(isSafeImageSrc('/assets/logos/GoodDeedLogo-Transparent-Horizontal.png'), true);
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

test('deleteSubmissionFromStore removes the target good deed and persists to localStorage', () => {
  const baseState = loadStoreState();
  const stateWithDeeds = {
    ...baseState,
    userSubmissions: [
      {
        id: 'deed-1',
        campaignYear: 2026,
        createdAt: '2026-12-03T01:00:00.000Z',
        postcode: '2026',
        suburb: 'Bondi Beach',
        state: 'NSW' as const,
        localityId: '2026-nsw-bondi-beach',
        lat: -33.8915,
        lng: 151.2767,
        category: 'Kindness' as const,
        description: 'Helped a neighbour',
        status: 'recorded' as const,
        moderationStatus: 'approved' as const,
        isDemo: false,
      },
      {
        id: 'deed-2',
        campaignYear: 2026,
        createdAt: '2026-12-03T01:05:00.000Z',
        postcode: '3000',
        suburb: 'Melbourne',
        state: 'VIC' as const,
        localityId: '3000-vic-melbourne',
        lat: -37.8136,
        lng: 144.9631,
        category: 'Generosity' as const,
        status: 'recorded' as const,
        moderationStatus: 'approved' as const,
        isDemo: false,
      },
    ],
  };

  const nextState = deleteSubmissionFromStore(stateWithDeeds, 'deed-1');
  assert.equal(nextState.userSubmissions.length, 1);
  assert.equal(nextState.userSubmissions[0].id, 'deed-2');

  const reloaded = loadStoreState();
  assert.equal(reloaded.userSubmissions.length, 1);
  assert.equal(reloaded.userSubmissions[0].id, 'deed-2');
});

test('showUnderConstructionBanner defaults to true and persists when toggled off', () => {
  const initial = loadStoreState();
  assert.equal(initial.settings.showUnderConstructionBanner, true);

  saveStoreState({
    ...initial,
    settings: {
      ...initial.settings,
      showUnderConstructionBanner: false,
    },
  });

  const reloaded = loadStoreState();
  assert.equal(reloaded.settings.showUnderConstructionBanner, false);
});

test('CMS update*InStore helpers update fields, preserve id/displayOrder/slug, and persist to localStorage', () => {
  let state = loadStoreState();

  state = addStatementToStore(state, {
    fullName: 'Dr Jane Smith',
    position: 'Director',
    organisation: 'Unity AU',
    statement: 'Original statement.',
    status: 'draft',
  });
  const stmtId = state.statements[0].id;
  const stmtOrder = state.statements[0].displayOrder;
  state = updateStatementInStore(state, stmtId, {
    statement: 'Updated statement.',
    status: 'published',
  });
  assert.equal(state.statements[0].id, stmtId);
  assert.equal(state.statements[0].displayOrder, stmtOrder);
  assert.equal(state.statements[0].statement, 'Updated statement.');
  assert.equal(state.statements[0].status, 'published');

  state = addOrganisationToStore(state, {
    name: 'Community Care',
    category: 'Charity',
    status: 'draft',
  });
  const orgId = state.organisations[0].id;
  const orgOrder = state.organisations[0].displayOrder;
  state = updateOrganisationInStore(state, orgId, { name: 'Community Care AU', status: 'published' });
  assert.equal(state.organisations[0].id, orgId);
  assert.equal(state.organisations[0].displayOrder, orgOrder);
  assert.equal(state.organisations[0].name, 'Community Care AU');

  state = addMediaReleaseToStore(state, {
    title: 'Original Release Title',
    summary: 'Old summary',
    fullContent: 'Old content',
    publishedAt: '2026-12-03',
    status: 'draft',
  });
  const mrId = state.mediaReleases[0].id;
  const mrSlug = state.mediaReleases[0].slug;
  state = updateMediaReleaseInStore(state, mrId, { title: 'Edited Release Title', status: 'published' });
  assert.equal(state.mediaReleases[0].id, mrId);
  assert.equal(state.mediaReleases[0].slug, mrSlug);
  assert.equal(state.mediaReleases[0].title, 'Edited Release Title');

  state = addMediaCoverageToStore(state, {
    title: 'Original Coverage',
    organisation: 'ABC',
    publishedAt: '2026-12-03',
    mediaType: 'Television',
    externalUrl: 'https://abc.net.au/old',
    status: 'draft',
  });
  const covId = state.mediaCoverage[0].id;
  state = updateMediaCoverageInStore(state, covId, { title: 'Updated Coverage', organisation: 'SBS' });
  assert.equal(state.mediaCoverage[0].id, covId);
  assert.equal(state.mediaCoverage[0].title, 'Updated Coverage');
  assert.equal(state.mediaCoverage[0].organisation, 'SBS');

  state = addResourceToStore(state, {
    title: 'Original Resource',
    category: 'Videos',
    description: 'Old desc',
    fileFormat: 'Video',
    downloadUrl: 'https://youtu.be/dQw4w9WgXcQ',
    status: 'draft',
  });
  const resId = state.resources[0].id;
  state = updateResourceInStore(state, resId, { title: 'Updated Resource', status: 'published' });
  assert.equal(state.resources[0].id, resId);
  assert.equal(state.resources[0].title, 'Updated Resource');
  assert.equal(state.resources[0].status, 'published');

  const reloaded = loadStoreState();
  assert.equal(reloaded.statements[0].statement, 'Updated statement.');
  assert.equal(reloaded.organisations[0].name, 'Community Care AU');
  assert.equal(reloaded.mediaReleases[0].title, 'Edited Release Title');
  assert.equal(reloaded.mediaCoverage[0].organisation, 'SBS');
  assert.equal(reloaded.resources[0].title, 'Updated Resource');
});
