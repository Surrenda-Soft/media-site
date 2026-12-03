import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';
import {
  addMediaCoverageToStore,
  addMediaReleaseToStore,
  addResourceToStore,
  deleteResourceFromStore,
  getVisibleMediaCoverage,
  getVisibleMediaReleases,
  getVisibleResources,
  loadStoreState,
  setResourceStatusInStore,
} from '../../src/services/campaignRepository.ts';
import {
  decodeFirestoreDocument,
  publishSiteContentSnapshot,
  type FirestoreValue,
  type SiteContentSnapshotDocument,
} from '../../src/services/firebaseSnapshotAdapter.ts';
import type { CampaignResource, MediaCoverageItem } from '../../src/types/campaign.ts';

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

const RESOURCE_CATEGORIES: ReadonlyArray<{
  category: CampaignResource['category'];
  fileFormat: string;
  downloadUrl: string;
}> = [
  {
    category: 'Official Logos',
    fileFormat: 'PNG',
    downloadUrl: '/assets/logos/GoodDeedLogo-Transparent-Horizontal.png',
  },
  {
    category: 'Social Media Resources',
    fileFormat: 'PNG',
    downloadUrl: 'https://cdn.example.org.au/social-tile.png',
  },
  {
    category: 'Printable Resources',
    fileFormat: 'PDF',
    downloadUrl: 'https://cdn.example.org.au/poster-a4.pdf',
  },
  {
    category: 'National Campaign Documents',
    fileFormat: 'TXT',
    downloadUrl: 'https://cdn.example.org.au/national-statement.txt',
  },
  {
    category: 'Faith Community Resources',
    fileFormat: 'PDF',
    downloadUrl: 'https://cdn.example.org.au/faith-pack.pdf',
  },
  {
    category: 'Schools & Workplaces',
    fileFormat: 'PDF',
    downloadUrl: 'https://cdn.example.org.au/school-kit.pdf',
  },
  {
    category: 'Videos',
    fileFormat: 'Video',
    downloadUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  },
];

const MEDIA_COVERAGE_TYPES: ReadonlyArray<MediaCoverageItem['mediaType']> = [
  'Television',
  'Radio',
  'Newspaper',
  'Online',
  'Video',
];

test('Admin adding all 7 resource types makes published items appear on Resources tab and keeps drafts hidden', () => {
  let state = loadStoreState();
  const basePublishedCount = getVisibleResources(state.resources, 'All').length;

  for (const spec of RESOURCE_CATEGORIES) {
    state = addResourceToStore(state, {
      title: `Published ${spec.category}`,
      category: spec.category,
      description: `Published resource for ${spec.category}`,
      fileFormat: spec.fileFormat,
      downloadUrl: spec.downloadUrl,
      status: 'published',
    });
    state = addResourceToStore(state, {
      title: `Draft ${spec.category}`,
      category: spec.category,
      description: `Draft resource for ${spec.category}`,
      fileFormat: spec.fileFormat,
      downloadUrl: spec.downloadUrl,
      status: 'draft',
    });
  }

  const allVisible = getVisibleResources(state.resources, 'All');
  assert.equal(allVisible.length, basePublishedCount + RESOURCE_CATEGORIES.length);

  for (const spec of RESOURCE_CATEGORIES) {
    const pubTitle = `Published ${spec.category}`;
    const draftTitle = `Draft ${spec.category}`;

    assert.ok(allVisible.some((r) => r.title === pubTitle));
    assert.ok(!allVisible.some((r) => r.title === draftTitle));

    const categoryVisible = getVisibleResources(state.resources, spec.category);
    assert.ok(categoryVisible.some((r) => r.title === pubTitle));
    assert.ok(!categoryVisible.some((r) => r.title === draftTitle));
    assert.ok(categoryVisible.every((r) => r.category === spec.category));
  }

  // Promoting a draft makes it visible on Resources; deleting removes it
  const draftVideos = state.resources.find((r) => r.title === 'Draft Videos');
  assert.ok(draftVideos);
  state = setResourceStatusInStore(state, draftVideos.id, 'published');
  assert.ok(getVisibleResources(state.resources, 'Videos').some((r) => r.title === 'Draft Videos'));

  state = deleteResourceFromStore(state, draftVideos.id);
  assert.ok(!getVisibleResources(state.resources, 'Videos').some((r) => r.title === 'Draft Videos'));
});

test('Admin adding Media Releases and all 5 Media Coverage types appears on Media tab and excludes drafts', () => {
  let state = loadStoreState();
  const baseReleases = getVisibleMediaReleases(state.mediaReleases).length;

  state = addMediaReleaseToStore(state, {
    title: 'Older Release',
    summary: 'Older summary',
    fullContent: 'Older full content',
    publishedAt: '2026-11-15',
    status: 'published',
  });
  state = addMediaReleaseToStore(state, {
    title: 'Newest Release',
    summary: 'Newest summary',
    fullContent: 'Newest full content',
    publishedAt: '2026-12-10',
    status: 'published',
  });
  state = addMediaReleaseToStore(state, {
    title: 'Draft Release',
    summary: 'Draft summary',
    fullContent: 'Draft full content',
    publishedAt: '2026-12-12',
    status: 'draft',
  });

  const visibleReleases = getVisibleMediaReleases(state.mediaReleases);
  assert.equal(visibleReleases.length, baseReleases + 2);
  assert.equal(visibleReleases[0].title, 'Newest Release');
  assert.ok(!visibleReleases.some((r) => r.title === 'Draft Release'));

  for (const mediaType of MEDIA_COVERAGE_TYPES) {
    state = addMediaCoverageToStore(state, {
      title: `Published ${mediaType} Segment`,
      organisation: `${mediaType} Network`,
      publishedAt: '2026-12-03',
      mediaType,
      externalUrl: `https://example.org.au/${mediaType.toLowerCase()}-pub`,
      status: 'published',
    });
    state = addMediaCoverageToStore(state, {
      title: `Draft ${mediaType} Segment`,
      organisation: `${mediaType} Network`,
      publishedAt: '2026-12-03',
      mediaType,
      externalUrl: `https://example.org.au/${mediaType.toLowerCase()}-draft`,
      status: 'draft',
    });
  }

  const allCoverage = getVisibleMediaCoverage(state.mediaCoverage, 'All');
  assert.equal(allCoverage.length, MEDIA_COVERAGE_TYPES.length);

  for (const mediaType of MEDIA_COVERAGE_TYPES) {
    const pubTitle = `Published ${mediaType} Segment`;
    const draftTitle = `Draft ${mediaType} Segment`;
    assert.ok(allCoverage.some((c) => c.title === pubTitle));
    assert.ok(!allCoverage.some((c) => c.title === draftTitle));

    const filtered = getVisibleMediaCoverage(state.mediaCoverage, mediaType);
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].title, pubTitle);
    assert.equal(filtered[0].mediaType, mediaType);
  }
});

test('Resources and Media collections stay isolated across tabs (including Videos)', () => {
  let state = loadStoreState();
  const initialReleases = getVisibleMediaReleases(state.mediaReleases).length;
  const initialCoverage = getVisibleMediaCoverage(state.mediaCoverage, 'All').length;
  const initialResources = getVisibleResources(state.resources, 'All').length;

  state = addResourceToStore(state, {
    title: 'Resources Tab Video',
    category: 'Videos',
    description: 'Campaign video for Resources',
    fileFormat: 'Video',
    downloadUrl: 'https://youtu.be/dQw4w9WgXcQ',
    status: 'published',
  });

  assert.equal(getVisibleResources(state.resources, 'All').length, initialResources + 1);
  assert.equal(getVisibleMediaReleases(state.mediaReleases).length, initialReleases);
  assert.equal(getVisibleMediaCoverage(state.mediaCoverage, 'All').length, initialCoverage);

  state = addMediaCoverageToStore(state, {
    title: 'Media Tab Video Interview',
    organisation: 'ABC News',
    publishedAt: '2026-12-03',
    mediaType: 'Video',
    externalUrl: 'https://abc.net.au/news/video-1',
    status: 'published',
  });
  state = addMediaReleaseToStore(state, {
    title: 'Media Tab Press Release',
    summary: 'Summary',
    fullContent: 'Full body',
    publishedAt: '2026-12-03',
    status: 'published',
  });

  assert.equal(getVisibleResources(state.resources, 'All').length, initialResources + 1);
  assert.equal(getVisibleMediaReleases(state.mediaReleases).length, initialReleases + 1);
  assert.equal(getVisibleMediaCoverage(state.mediaCoverage, 'All').length, initialCoverage + 1);
});

test('publishSiteContentSnapshot persists all published resource & media types and omits drafts', async () => {
  let state = loadStoreState();

  for (const spec of RESOURCE_CATEGORIES) {
    state = addResourceToStore(state, {
      title: `Live ${spec.category}`,
      category: spec.category,
      description: `Live ${spec.category}`,
      fileFormat: spec.fileFormat,
      downloadUrl: spec.downloadUrl,
      status: 'published',
    });
    state = addResourceToStore(state, {
      title: `Unpublished ${spec.category}`,
      category: spec.category,
      description: `Draft ${spec.category}`,
      fileFormat: spec.fileFormat,
      downloadUrl: spec.downloadUrl,
      status: 'draft',
    });
  }

  for (const mediaType of MEDIA_COVERAGE_TYPES) {
    state = addMediaCoverageToStore(state, {
      title: `Live ${mediaType}`,
      organisation: `${mediaType} Org`,
      publishedAt: '2026-12-03',
      mediaType,
      externalUrl: `https://example.org.au/${mediaType.toLowerCase()}`,
      status: 'published',
    });
    state = addMediaCoverageToStore(state, {
      title: `Unpublished ${mediaType}`,
      organisation: `${mediaType} Org`,
      publishedAt: '2026-12-03',
      mediaType,
      externalUrl: `https://example.org.au/${mediaType.toLowerCase()}-draft`,
      status: 'draft',
    });
  }

  state = addMediaReleaseToStore(state, {
    title: 'Live Release',
    summary: 'Live summary',
    fullContent: 'Live content',
    publishedAt: '2026-12-03',
    status: 'published',
  });
  state = addMediaReleaseToStore(state, {
    title: 'Unpublished Release',
    summary: 'Draft summary',
    fullContent: 'Draft content',
    publishedAt: '2026-12-03',
    status: 'draft',
  });

  let capturedDoc: { fields?: Record<string, FirestoreValue> } | null = null;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
    capturedDoc = JSON.parse(String(init?.body ?? '{}')) as { fields?: Record<string, FirestoreValue> };
    return new Response(JSON.stringify({ name: 'publicSnapshots/site-content' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    await publishSiteContentSnapshot(
      { projectId: 'good-deed-day-au', apiKey: 'test-key' },
      'test-admin-token',
      {
        settings: state.settings,
        statements: state.statements.filter((s) => s.status === 'published'),
        organisations: state.organisations.filter((o) => o.status === 'published'),
        mediaReleases: state.mediaReleases.filter((r) => r.status === 'published'),
        mediaCoverage: state.mediaCoverage.filter((c) => c.status === 'published'),
        resources: state.resources.filter((r) => r.status === 'published'),
        updatedAt: '2026-12-03T03:00:00.000Z',
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }

  assert.ok(capturedDoc);
  const decoded = decodeFirestoreDocument<SiteContentSnapshotDocument>(capturedDoc);

  const liveResources = getVisibleResources(decoded.resources, 'All');
  for (const spec of RESOURCE_CATEGORIES) {
    assert.ok(liveResources.some((r) => r.title === `Live ${spec.category}`));
    assert.ok(!liveResources.some((r) => r.title === `Unpublished ${spec.category}`));
  }

  const liveCoverage = getVisibleMediaCoverage(decoded.mediaCoverage, 'All');
  for (const mediaType of MEDIA_COVERAGE_TYPES) {
    assert.ok(liveCoverage.some((c) => c.title === `Live ${mediaType}`));
    assert.ok(!liveCoverage.some((c) => c.title === `Unpublished ${mediaType}`));
  }

  const liveReleases = getVisibleMediaReleases(decoded.mediaReleases);
  assert.ok(liveReleases.some((r) => r.title === 'Live Release'));
  assert.ok(!liveReleases.some((r) => r.title === 'Unpublished Release'));
});
