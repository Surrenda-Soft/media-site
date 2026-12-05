import { expect, test } from '@playwright/test';
import { attachFirebaseSimulators, TINY_PDF_BUFFER, TINY_PNG_BUFFER } from './helpers/firebaseSimulator';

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

  // 7. Inline Edit (Save Changes) & Unpublish / Republish for Media Releases, Media Coverage & Resources
  await page.goto('/admin');
  await page.getByRole('tab', { name: 'Media & Press' }).click();

  // Inline Edit Media Release
  const releaseRow = page.locator('strong', { hasText: /^UAT Published National Launch Release$/ }).locator('xpath=ancestor::div[2]');
  await releaseRow.getByRole('button', { name: 'Edit' }).click();
  await expect(page.locator('#rel-title')).toHaveValue('UAT Published National Launch Release');
  await page.locator('#rel-title').fill('UAT Updated National Launch Release');
  await page.locator('#rel-summary').fill('Updated summary for the published UAT media release.');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByText('UAT Updated National Launch Release')).toBeVisible();

  // Unpublish Media Release
  const updatedReleaseRow = page.locator('strong', { hasText: /^UAT Updated National Launch Release$/ }).locator('xpath=ancestor::div[2]');
  await updatedReleaseRow.getByRole('button', { name: 'Unpublish', exact: true }).click();
  await expect(updatedReleaseRow.getByText('draft', { exact: true })).toBeVisible();

  // Inline Edit Media Coverage
  const radioCoverageRow = page.locator('strong', { hasText: /^UAT Radio Story$/ }).locator('xpath=ancestor::div[2]');
  await radioCoverageRow.getByRole('button', { name: 'Edit' }).click();
  await expect(page.locator('#cov-title')).toHaveValue('UAT Radio Story');
  await page.locator('#cov-title').fill('UAT Updated Radio Story');
  await page.locator('#cov-org').fill('AU Updated Radio Network');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByText('UAT Updated Radio Story')).toBeVisible();

  // Unpublish Media Coverage
  const newspaperCoverageRow = page.locator('strong', { hasText: /^UAT Newspaper Story$/ }).locator('xpath=ancestor::div[2]');
  await newspaperCoverageRow.getByRole('button', { name: 'Unpublish', exact: true }).click();
  await expect(newspaperCoverageRow.getByText('draft', { exact: true })).toBeVisible();

  // Switch to Resources & Videos tab: Inline Edit & Unpublish Resource
  await page.getByRole('tab', { name: 'Resources & Videos' }).click();

  const logoResourceRow = page.locator('strong', { hasText: /^UAT Official Logo PNG$/ }).locator('xpath=ancestor::div[2]');
  await logoResourceRow.getByRole('button', { name: 'Edit' }).click();
  await expect(page.locator('#res-title')).toHaveValue('UAT Official Logo PNG');
  await page.locator('#res-title').fill('UAT Updated Official Logo PNG');
  await page.locator('#res-desc').fill('Updated description for official horizontal logo.');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByText('UAT Updated Official Logo PNG')).toBeVisible();

  const socialTileRow = page.locator('strong', { hasText: /^UAT Social Tile PNG$/ }).locator('xpath=ancestor::div[2]');
  await socialTileRow.getByRole('button', { name: 'Unpublish', exact: true }).click();
  await expect(socialTileRow.getByText('draft', { exact: true })).toBeVisible();

  // Publish snapshot and verify edits + unpublishes propagated to /media and /resources
  await page.getByRole('button', { name: 'Save & Publish changes' }).click();
  await expect(page.getByText('Published publicSnapshots/site-content.')).toBeVisible();

  await page.goto('/media');
  await expect(page.getByRole('heading', { name: 'UAT Updated National Launch Release' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'UAT Newspaper Story' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'UAT Updated Radio Story' })).toBeVisible();
  await expect(page.getByText(/AU Updated Radio Network/)).toBeVisible();

  await page.goto('/resources');
  await expect(page.getByRole('heading', { name: 'UAT Updated Official Logo PNG' })).toBeVisible();
  await expect(page.getByText('Updated description for official horizontal logo.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'UAT Social Tile PNG' })).toHaveCount(0);

  // Republish items in Admin and verify they reappear on /media and /resources
  await page.goto('/admin');
  await page.getByRole('tab', { name: 'Media & Press' }).click();
  const republishReleaseRow = page.locator('strong', { hasText: /^UAT Updated National Launch Release$/ }).locator('xpath=ancestor::div[2]');
  await republishReleaseRow.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(republishReleaseRow.getByText('published', { exact: true })).toBeVisible();

  const republishNewspaperRow = page.locator('strong', { hasText: /^UAT Newspaper Story$/ }).locator('xpath=ancestor::div[2]');
  await republishNewspaperRow.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(republishNewspaperRow.getByText('published', { exact: true })).toBeVisible();

  await page.getByRole('tab', { name: 'Resources & Videos' }).click();
  const republishSocialTileRow = page.locator('strong', { hasText: /^UAT Social Tile PNG$/ }).locator('xpath=ancestor::div[2]');
  await republishSocialTileRow.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(republishSocialTileRow.getByText('published', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Save & Publish changes' }).click();
  await expect(page.getByText('Published publicSnapshots/site-content.')).toBeVisible();

  await page.goto('/media');
  await expect(page.getByRole('heading', { name: 'UAT Updated National Launch Release' })).toBeVisible();
  await expect(page.getByText('Updated summary for the published UAT media release.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'UAT Newspaper Story' })).toBeVisible();

  await page.goto('/resources');
  await expect(page.getByRole('heading', { name: 'UAT Social Tile PNG' })).toBeVisible();

  // 8. Delete & Reload Persistence
  await page.goto('/admin');
  await page.getByRole('tab', { name: 'Media & Press' }).click();
  await page.getByRole('button', { name: 'Delete UAT Updated National Launch Release' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Confirm Delete' }).click();

  await page.getByRole('button', { name: 'Delete UAT Television Story' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Confirm Delete' }).click();

  await page.getByRole('tab', { name: 'Resources & Videos' }).click();
  await page.getByRole('button', { name: 'Delete UAT Campaign Video' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Confirm Delete' }).click();

  await page.getByRole('button', { name: 'Save & Publish changes' }).click();
  await expect(page.getByText('Published publicSnapshots/site-content.')).toBeVisible();

  await page.goto('/media');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'UAT Updated National Launch Release' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'UAT Television Story' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'UAT Updated Radio Story' })).toBeVisible();

  await page.goto('/resources');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'UAT Campaign Video' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'UAT Updated Official Logo PNG' })).toBeVisible();
});
