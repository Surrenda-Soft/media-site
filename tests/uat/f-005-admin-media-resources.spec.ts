import { expect, test, type Page } from '@playwright/test';

// 1x1 transparent PNG (68 bytes)
const TINY_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

const TINY_PDF_BUFFER = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n',
  'utf-8'
);

interface BucketObject {
  name: string;
  contentType: string;
  bytes: Buffer;
}

function makeAdminJwt(email: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      email,
      admin: true,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
  ).toString('base64url');
  return `${header}.${payload}.simulated-signature`;
}

async function attachFirebaseSimulators(page: Page) {
  const bucket = new Map<string, BucketObject>();
  let siteContentDoc: Record<string, unknown> | null = null;

  // 1. Firebase Auth Simulator
  await page.route(/identitytoolkit\.googleapis\.com\/v1\/accounts:signInWithPassword/, async (route) => {
    const body = route.request().postDataJSON() as { email?: string };
    const email = body?.email ?? 'admin@gooddeedday.org.au';
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        idToken: makeAdminJwt(email),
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

    if (url.pathname.endsWith(':runQuery') && method === 'POST') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
      return;
    }

    if (url.pathname.endsWith('/publicSnapshots/site-content')) {
      if (method === 'PATCH') {
        const authHeader = req.headers()['authorization'] ?? '';
        expect(authHeader).toMatch(/^Bearer\s+\S+/);
        siteContentDoc = req.postDataJSON() as Record<string, unknown>;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            name: 'projects/good-deed-day-au/databases/(default)/documents/publicSnapshots/site-content',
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
            name: 'projects/good-deed-day-au/databases/(default)/documents/publicSnapshots/site-content',
            ...siteContentDoc,
          }),
        });
        return;
      }
    }

    if (url.pathname.includes('/publicSnapshots/map-') && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          name: 'projects/good-deed-day-au/databases/(default)/documents/publicSnapshots/map-2026',
          fields: {
            campaignYear: { integerValue: '2026' },
            totalDeeds: { integerValue: '0' },
            communitiesIlluminated: { integerValue: '0' },
            statesParticipating: { integerValue: '0' },
            stateBreakdown: { mapValue: { fields: {} } },
            countsByLocality: { mapValue: { fields: {} } },
            recentDeeds: { arrayValue: { values: [] } },
            updatedAt: { stringValue: new Date().toISOString() },
          },
        }),
      });
      return;
    }

    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) });
  });

  // 4. Simulated YouTube Thumbnail route
  await page.route(/img\.youtube\.com\/vi\/[^/]+\/hqdefault\.jpg/, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'image/png',
      body: TINY_PNG_BUFFER,
    });
  });

  return {
    bucket,
    getSiteContentDoc: () => siteContentDoc,
  };
}

const FILE_RESOURCE_TYPES = [
  {
    category: 'Official Logos',
    title: 'UAT Official Logo PNG',
    description: 'High-resolution official horizontal logo for partners.',
    fileName: 'uat-official-logo.png',
    mimeType: 'image/png',
    buffer: TINY_PNG_BUFFER,
  },
  {
    category: 'Social Media Resources',
    title: 'UAT Social Tile PNG',
    description: 'Square social media sharing graphic.',
    fileName: 'uat-social-tile.png',
    mimeType: 'image/png',
    buffer: TINY_PNG_BUFFER,
  },
  {
    category: 'Printable Resources',
    title: 'UAT Printable Poster PDF',
    description: 'A4 printable noticeboard poster.',
    fileName: 'uat-poster-a4.pdf',
    mimeType: 'application/pdf',
    buffer: TINY_PDF_BUFFER,
  },
  {
    category: 'National Campaign Documents',
    title: 'UAT National Briefing PDF',
    description: 'Official national campaign briefing pack.',
    fileName: 'uat-national-briefing.pdf',
    mimeType: 'application/pdf',
    buffer: TINY_PDF_BUFFER,
  },
  {
    category: 'Faith Community Resources',
    title: 'UAT Faith Announcement PDF',
    description: 'Announcement sheet for congregations.',
    fileName: 'uat-faith-pack.pdf',
    mimeType: 'application/pdf',
    buffer: TINY_PDF_BUFFER,
  },
  {
    category: 'Schools & Workplaces',
    title: 'UAT School Participation Kit PDF',
    description: 'Classroom and workplace activity pack.',
    fileName: 'uat-school-kit.pdf',
    mimeType: 'application/pdf',
    buffer: TINY_PDF_BUFFER,
  },
] as const;

const COVERAGE_TYPES = ['Television', 'Radio', 'Newspaper', 'Online', 'Video'] as const;

test('Admin uploads every resource & media type to simulated bucket and publishes to Media & Resources pages', async ({
  page,
}) => {
  const sim = await attachFirebaseSimulators(page);

  // 1. Sign into /admin
  await page.goto('/admin');
  await page.locator('#admin-email').fill('admin@gooddeedday.org.au');
  await page.locator('#admin-password').fill('simulated-admin-pass');
  await page.getByRole('button', { name: 'Sign In to Admin' }).click();

  await expect(page.getByText('Live Admin Console')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save & Publish changes' })).toBeVisible();

  // 2. Media & Press tab: add published & draft Media Release + all 5 Media Coverage types
  await page.getByRole('tab', { name: 'Media & Press' }).click();

  await page.locator('#rel-title').fill('UAT Published National Launch Release');
  await page.locator('#rel-summary').fill('Summary for the published UAT media release.');
  await page.locator('#rel-content').fill('Full text of the published UAT media release.');
  await page.locator('#rel-status').selectOption('published');
  await page.getByRole('button', { name: 'Add Media Release' }).click();
  await expect(page.getByText('Media release added.')).toBeVisible();

  await page.locator('#rel-title').fill('UAT Draft Unlisted Release');
  await page.locator('#rel-summary').fill('Draft summary that must stay hidden.');
  await page.locator('#rel-content').fill('Draft release text.');
  await page.locator('#rel-status').selectOption('draft');
  await page.getByRole('button', { name: 'Add Media Release' }).click();
  await expect(page.getByText('UAT Draft Unlisted Release')).toBeVisible();

  for (const mediaType of COVERAGE_TYPES) {
    await page.locator('#cov-title').fill(`UAT ${mediaType} Story`);
    await page.locator('#cov-org').fill(`AU ${mediaType} Network`);
    await page.locator('#cov-type').selectOption(mediaType);
    await page.locator('#cov-status').selectOption('published');
    await page.locator('#cov-url').fill(`https://example.org.au/${mediaType.toLowerCase()}-story`);
    await page.getByRole('button', { name: 'Add Coverage' }).click();
    await expect(page.getByText(`UAT ${mediaType} Story`)).toBeVisible();
  }

  await page.locator('#cov-title').fill('UAT Draft Hidden Coverage');
  await page.locator('#cov-org').fill('Hidden Outlet');
  await page.locator('#cov-type').selectOption('Online');
  await page.locator('#cov-status').selectOption('draft');
  await page.locator('#cov-url').fill('https://example.org.au/hidden-coverage');
  await page.getByRole('button', { name: 'Add Coverage' }).click();
  await expect(page.getByText('UAT Draft Hidden Coverage')).toBeVisible();

  // 3. Resources & Videos tab: upload real files to simulated bucket for all 6 file categories + 1 Video + 1 Draft
  await page.getByRole('tab', { name: 'Resources & Videos' }).click();

  for (const item of FILE_RESOURCE_TYPES) {
    await page.locator('#res-file').setInputFiles({
      name: item.fileName,
      mimeType: item.mimeType,
      buffer: item.buffer,
    });

    await expect(page.locator('#res-url')).toHaveValue(/firebasestorage\.googleapis\.com/);

    await page.locator('#res-title').fill(item.title);
    await page.locator('#res-cat').selectOption(item.category);
    await page.locator('#res-status').selectOption('published');
    await page.locator('#res-desc').fill(item.description);
    await page.getByRole('button', { name: 'Add Resource' }).click();

    await expect(page.getByText(item.title)).toBeVisible();
  }

  // Assert all 6 uploaded files landed in the simulated Storage bucket with non-empty bytes
  expect(sim.bucket.size).toBe(FILE_RESOURCE_TYPES.length);
  const bucketEntries = Array.from(sim.bucket.values());
  for (const item of FILE_RESOURCE_TYPES) {
    const match = bucketEntries.find((obj) => obj.name.endsWith(item.fileName));
    expect(match, `Expected ${item.fileName} to be uploaded to simulated bucket`).toBeDefined();
    expect(match?.contentType).toBe(item.mimeType);
    expect(match?.bytes.length).toBe(item.buffer.length);
  }

  // Add Videos resource
  await page.locator('#res-title').fill('UAT Campaign Video');
  await page.locator('#res-cat').selectOption('Videos');
  await page.locator('#res-status').selectOption('published');
  await page.locator('#res-desc').fill('Official campaign introduction video.');
  await page.locator('#res-url').fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  await page.getByRole('button', { name: 'Add Resource' }).click();
  await expect(page.getByText('UAT Campaign Video')).toBeVisible();

  // Add a Draft resource to confirm drafts do not appear publicly
  await page.locator('#res-title').fill('UAT Draft Secret Resource');
  await page.locator('#res-cat').selectOption('Printable Resources');
  await page.locator('#res-status').selectOption('draft');
  await page.locator('#res-desc').fill('Draft resource that must not be published.');
  await page.locator('#res-url').fill('https://example.org.au/draft.pdf');
  await page.getByRole('button', { name: 'Add Resource' }).click();
  await expect(page.getByText('UAT Draft Secret Resource')).toBeVisible();

  // 4. Publish Live Snapshot to simulated Firestore (automatically clears local cache)
  await page.getByRole('button', { name: 'Save & Publish changes' }).click();
  await expect(page.getByText('Published publicSnapshots/site-content.')).toBeVisible();
  expect(sim.getSiteContentDoc()).not.toBeNull();

  // 5. Verify on /resources page
  await page.goto('/resources');

  for (const item of FILE_RESOURCE_TYPES) {
    await expect(page.getByRole('heading', { name: item.title })).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: 'UAT Campaign Video' })).toBeVisible();
  await expect(page.getByText('UAT Draft Secret Resource')).toHaveCount(0);

  // Confirm uploaded PNG preview actually loaded from the simulated Storage bucket
  const logoPreviewImg = page.getByRole('img', { name: 'UAT Official Logo PNG' });
  await expect(logoPreviewImg).toBeVisible();
  const naturalWidth = await logoPreviewImg.evaluate((img: HTMLImageElement) => img.naturalWidth);
  expect(naturalWidth).toBeGreaterThan(0);

  // Confirm Video resource automatically derived and loaded its thumbnail from the YouTube URL
  const videoThumbImg = page.getByRole('img', { name: 'UAT Campaign Video' });
  await expect(videoThumbImg).toBeVisible();
  await expect(videoThumbImg).toHaveAttribute('src', 'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
  const videoThumbWidth = await videoThumbImg.evaluate((img: HTMLImageElement) => img.naturalWidth);
  expect(videoThumbWidth).toBeGreaterThan(0);

  // Click through each of the 7 resource category filter tabs
  for (const item of FILE_RESOURCE_TYPES) {
    await page.getByRole('tab', { name: item.category }).click();
    await expect(page.getByRole('heading', { name: item.title })).toBeVisible();
  }
  await page.getByRole('tab', { name: 'Videos' }).click();
  await expect(page.getByRole('heading', { name: 'UAT Campaign Video' })).toBeVisible();

  // 6. Verify on /media page
  await page.goto('/media');
  await expect(page.getByRole('heading', { name: 'UAT Published National Launch Release' })).toBeVisible();
  await expect(page.getByText('UAT Draft Unlisted Release')).toHaveCount(0);

  for (const mediaType of COVERAGE_TYPES) {
    await expect(page.getByRole('heading', { name: `UAT ${mediaType} Story` })).toBeVisible();
  }
  await expect(page.getByText('UAT Draft Hidden Coverage')).toHaveCount(0);

  // Filter through each of the 5 media coverage type buttons
  for (const mediaType of COVERAGE_TYPES) {
    await page.getByRole('button', { name: mediaType, exact: true }).click();
    await expect(page.getByRole('heading', { name: `UAT ${mediaType} Story` })).toBeVisible();
  }
});
