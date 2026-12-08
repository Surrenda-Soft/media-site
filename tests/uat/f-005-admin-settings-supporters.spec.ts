import { expect, test } from '@playwright/test';
import { attachFirebaseSimulators, TINY_PNG_BUFFER } from './helpers/firebaseSimulator';

test('Admin Auth lifecycle, Settings & Video, and Logos & Supporters propagate to public site', async ({ page }) => {
  const sim = await attachFirebaseSimulators(page);

  // 0. Auth Lifecycle
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Campaign Administration' })).toBeVisible();

  // Invalid password
  await page.locator('#admin-email').fill('admin@gooddeedday.org.au');
  await page.locator('#admin-password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign In to Admin' }).click();
  await expect(page.getByRole('alert')).toContainText('Invalid email or password');

  // Non-admin user (no admin/editor claim)
  await page.locator('#admin-email').fill('viewer@gooddeedday.org.au');
  await page.locator('#admin-password').fill('simulated-admin-pass');
  await page.getByRole('button', { name: 'Sign In to Admin' }).click();
  await expect(page.getByRole('alert')).toContainText('does not have admin or editor permissions');

  // Valid admin sign-in
  await page.locator('#admin-email').fill('admin@gooddeedday.org.au');
  await page.locator('#admin-password').fill('simulated-admin-pass');
  await page.getByRole('button', { name: 'Sign In to Admin' }).click();
  await expect(page.getByText('Live Admin Console')).toBeVisible();

  // 1. Tab 1: Settings & Video
  // Toggle Under Construction banner OFF and verify Unsaved changes badge appears
  const bannerCheckbox = page.getByLabel(/Show.*Under Construction.*banner/i);
  await expect(bannerCheckbox).toBeChecked();
  await bannerCheckbox.uncheck();
  await expect(page.getByText(/Unsaved changes \(\d+\)/)).toBeVisible();

  // Uncheck Provisional Launch and update launch details + attribution
  const provisionalCheckbox = page.getByLabel('Mark National Media Launch as Provisional');
  await provisionalCheckbox.uncheck();
  await page.locator('#set-launch-date').fill('Tuesday, 15 December 2026');
  await page.locator('#set-launch-time').fill('9:30 am');
  await page.locator('#set-launch-loc').fill('Sydney Opera House Forecourt');
  await page.locator('#set-attribution').fill('UAT Verified Attribution');

  // Enable Story Video and verify invalid, Vimeo, and YouTube URL helpers
  await page.getByLabel(/Show Homepage §03/i).check();
  await page.locator('#set-video-url').fill('not-a-valid-video');
  await expect(page.getByText('Please enter a valid YouTube or Vimeo link.')).toBeVisible();
  await page.locator('#set-video-url').fill('https://vimeo.com/123456789');
  await expect(page.getByText('Valid embed detected: https://player.vimeo.com/video/123456789')).toBeVisible();
  await page.locator('#set-video-url').fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  await expect(page.getByText('Valid embed detected: https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0')).toBeVisible();

  // Enable Social section and configure all 4 social links
  await page.getByLabel(/Show Homepage §13/i).check();
  await page.locator('#set-social-facebook').fill('https://facebook.com/gooddeeddayau');
  await page.locator('#set-social-instagram').fill('https://instagram.com/gooddeeddayau');
  await page.locator('#set-social-linkedin').fill('https://linkedin.com/company/gooddeeddayau');
  await page.locator('#set-social-youtube').fill('https://youtube.com/@gooddeeddayau');

  // Capture initial 10-collection Overview counter cards in Tab 1
  const overviewCards = page.locator('.card-ivory');
  await expect(overviewCards).toHaveCount(10);
  const stmtOverviewCard = overviewCards.filter({ hasText: 'StatementsOfSupport' });
  const orgOverviewCard = overviewCards.filter({ hasText: 'SupportingOrganisations' });
  const initialStmtCount = Number(await stmtOverviewCard.locator('div').nth(1).innerText());
  const initialOrgCount = Number(await orgOverviewCard.locator('div').nth(1).innerText());

  // 2. Tab 2: Logos & Supporters
  await page.getByRole('tab', { name: 'Logos & Supporters' }).click();

  // Upload PNG logo + add Published Supporting Organisation
  await page.locator('#org-logo-file').setInputFiles({
    name: 'uat-partner-logo.png',
    mimeType: 'image/png',
    buffer: TINY_PNG_BUFFER,
  });
  await page.locator('#org-name').fill('UAT Partner Org');
  await page.locator('#org-website').fill('https://partner.example.org.au');
  await page.locator('#org-status').selectOption('published');
  await page.getByRole('button', { name: 'Add Organisation' }).click();
  await expect(page.getByText('UAT Partner Org')).toBeVisible();

  // Add Draft Supporting Organisation (must stay hidden on public site)
  await page.locator('#org-name').fill('UAT Draft Org');
  await page.locator('#org-status').selectOption('draft');
  await page.getByRole('button', { name: 'Add Organisation' }).click();
  await expect(page.getByText('UAT Draft Org')).toBeVisible();

  // Upload headshot + add Published Statement of Support
  await page.locator('#stmt-photo-file').setInputFiles({
    name: 'uat-leader.png',
    mimeType: 'image/png',
    buffer: TINY_PNG_BUFFER,
  });
  await page.locator('#stmt-name').fill('Dr. UAT Leader');
  await page.locator('#stmt-pos').fill('Community Chair');
  await page.locator('#stmt-org').fill('UAT Council');
  await page.locator('#stmt-text').fill('Standing together for 14 December.');
  await page.locator('#stmt-status').selectOption('published');
  await page.getByRole('button', { name: 'Add Statement' }).click();
  await expect(page.getByText('Dr. UAT Leader')).toBeVisible();

  // Add Draft Statement (must stay hidden on public site)
  await page.locator('#stmt-name').fill('Draft Leader');
  await page.locator('#stmt-text').fill('Internal draft statement.');
  await page.locator('#stmt-status').selectOption('draft');
  await page.getByRole('button', { name: 'Add Statement' }).click();
  await expect(page.getByText('Draft Leader')).toBeVisible();

  // Verify bucket received logo & photo
  expect(sim.bucket.size).toBe(2);

  // Verify 10-collection Overview counter cards in Tab 1 reflect added SupportingOrganisations and StatementsOfSupport
  await page.getByRole('tab', { name: 'Settings & Video' }).click();
  await expect(stmtOverviewCard.locator('div').nth(1)).toHaveText(String(initialStmtCount + 2));
  await expect(orgOverviewCard.locator('div').nth(1)).toHaveText(String(initialOrgCount + 2));
  await page.getByRole('tab', { name: 'Logos & Supporters' }).click();

  // Publish Live Snapshot and verify Unsaved changes badge clears
  await page.getByRole('button', { name: 'Save & Publish changes' }).click();
  await expect(page.getByText('Published publicSnapshots/site-content.')).toBeVisible();
  await expect(page.getByText(/Unsaved changes/)).toHaveCount(0);

  // Verify UAT Draft Org survives page.reload() in /admin via admin-drafts
  await page.reload();
  await expect(page.getByText('Live Admin Console')).toBeVisible();
  await page.getByRole('tab', { name: 'Logos & Supporters' }).click();
  await expect(page.getByText('UAT Draft Org')).toBeVisible();

  // Inline Edit on UAT Partner Org -> Save Changes
  await page.getByText('UAT Partner Org', { exact: true }).locator('xpath=../../..').getByRole('button', { name: 'Edit' }).click();
  await page.locator('#org-name').fill('UAT Partner Org Updated');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByText('UAT Partner Org Updated')).toBeVisible();

  // Inline Edit on Dr. UAT Leader Statement -> Save Changes -> Save & Publish changes
  await page.getByText('Dr. UAT Leader', { exact: true }).locator('xpath=../../..').getByRole('button', { name: 'Edit' }).click();
  await page.locator('#stmt-text').fill('Standing together for 14 December — updated.');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByText('Dr. UAT Leader')).toBeVisible();

  await page.getByRole('button', { name: 'Save & Publish changes' }).click();
  await expect(page.getByText('Published publicSnapshots/site-content.')).toBeVisible();
  await expect(page.getByText(/Unsaved changes/)).toHaveCount(0);

  // 3. Verify propagation on Public Pages (HomePage, Header, Footer, MediaPage)
  await page.goto('/');

  // Under Construction banner hidden
  await expect(page.locator('header').getByText('Under Construction')).toHaveCount(0);

  // §03 Story Video iframe
  const videoIframe = page.locator('iframe[title="The Good Deed Day Story"]');
  await expect(videoIframe).toBeVisible();
  await expect(videoIframe).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0');

  // §08 Statements of Support (published visible with updated text, draft hidden)
  await expect(page.getByRole('heading', { name: 'Dr. UAT Leader' })).toBeVisible();
  await expect(page.getByText('Standing together for 14 December — updated.')).toBeVisible();
  const leaderImg = page.getByRole('img', { name: 'Dr. UAT Leader' });
  await expect(leaderImg).toBeVisible();
  expect(await leaderImg.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByText('Draft Leader')).toHaveCount(0);

  // §09 Supporting Organisations (published visible with updated name, draft hidden)
  await expect(page.getByRole('link', { name: 'UAT Partner Org Updated' })).toBeVisible();
  const orgLogoImg = page.getByRole('img', { name: 'UAT Partner Org Updated logo' });
  await expect(orgLogoImg).toBeVisible();
  expect(await orgLogoImg.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByText('UAT Draft Org')).toHaveCount(0);

  // §10 National Media Launch (confirmed, updated date/time/location)
  await expect(page.getByText('Confirmed Launch Details')).toBeVisible();
  await expect(page.getByText('Tuesday, 15 December 2026 · 9:30 am')).toBeVisible();
  await expect(page.getByText('Sydney Opera House Forecourt')).toBeVisible();

  // §13 Social section (all 4 social links)
  await expect(page.getByRole('heading', { name: 'Goodness in Action' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Facebook' })).toHaveAttribute('href', 'https://facebook.com/gooddeeddayau');
  await expect(page.getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', 'https://instagram.com/gooddeeddayau');
  await expect(page.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://linkedin.com/company/gooddeeddayau');
  await expect(page.getByRole('link', { name: 'YouTube' })).toHaveAttribute('href', 'https://youtube.com/@gooddeeddayau');

  // Footer Attribution
  await expect(page.locator('footer').getByText('UAT Verified Attribution')).toBeVisible();

  // MediaPage launch details
  await page.goto('/media');
  await expect(page.getByText('Tuesday, 15 December 2026 · 9:30 am')).toBeVisible();
  await expect(page.getByText('Sydney Opera House Forecourt')).toBeVisible();

  // 4. Statement Unpublish/Republish, Vimeo embed, Delete propagation + Sign Out
  await page.goto('/admin');
  await page.getByRole('tab', { name: 'Logos & Supporters' }).click();

  // Unpublish Statement of Support and verify hidden on /
  const stmtRow = page.getByText('Dr. UAT Leader', { exact: true }).locator('xpath=../../..');
  await stmtRow.getByRole('button', { name: 'Unpublish' }).click();
  await expect(stmtRow.getByRole('button', { name: 'Publish' })).toBeVisible();
  await page.getByRole('button', { name: 'Save & Publish changes' }).click();
  await expect(page.getByText('Published publicSnapshots/site-content.')).toBeVisible();

  await page.goto('/');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Dr. UAT Leader' })).toHaveCount(0);

  // Republish Statement of Support and verify restored on /
  await page.goto('/admin');
  await page.getByRole('tab', { name: 'Logos & Supporters' }).click();
  const stmtRowRepublish = page.getByText('Dr. UAT Leader', { exact: true }).locator('xpath=../../..');
  await stmtRowRepublish.getByRole('button', { name: 'Publish' }).click();
  await expect(stmtRowRepublish.getByRole('button', { name: 'Unpublish' })).toBeVisible();
  await page.getByRole('button', { name: 'Save & Publish changes' }).click();
  await expect(page.getByText('Published publicSnapshots/site-content.')).toBeVisible();

  await page.goto('/');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Dr. UAT Leader' })).toBeVisible();
  await expect(page.getByText('Standing together for 14 December — updated.')).toBeVisible();

  // Restore Under Construction banner, switch Story Video to Vimeo, and delete Org + Statement
  await page.goto('/admin');
  await page.getByRole('tab', { name: 'Settings & Video' }).click();
  await page.getByLabel(/Show.*Under Construction.*banner/i).check();
  await page.locator('#set-video-url').fill('https://vimeo.com/123456789');
  await expect(page.getByText('Valid embed detected: https://player.vimeo.com/video/123456789')).toBeVisible();

  await page.getByRole('tab', { name: 'Logos & Supporters' }).click();
  await page.getByRole('button', { name: 'Delete UAT Partner Org Updated' }).click();
  const confirmOrgDialog = page.getByRole('alertdialog');
  await expect(confirmOrgDialog).toBeVisible();
  await confirmOrgDialog.getByRole('button', { name: 'Confirm Delete' }).click();
  await expect(page.getByText('UAT Partner Org Updated', { exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Delete statement by Dr. UAT Leader' }).click();
  const confirmDialog = page.getByRole('alertdialog');
  await expect(confirmDialog).toBeVisible();
  await confirmDialog.getByRole('button', { name: 'Confirm Delete' }).click();
  await expect(page.getByText('Dr. UAT Leader', { exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Save & Publish changes' }).click();
  await expect(page.getByText('Published publicSnapshots/site-content.')).toBeVisible();

  await page.getByRole('button', { name: 'Sign Out' }).click();
  await expect(page.getByRole('heading', { name: 'Campaign Administration' })).toBeVisible();

  // Reload / and verify banner restored, Vimeo iframe rendered, & deleted items gone
  await page.goto('/');
  await page.reload();
  await expect(page.locator('header').getByText('Under Construction')).toBeVisible();
  await expect(page.locator('iframe[title="The Good Deed Day Story"]')).toHaveAttribute(
    'src',
    'https://player.vimeo.com/video/123456789',
  );
  await expect(page.getByRole('link', { name: 'UAT Partner Org Updated' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Dr. UAT Leader' })).toHaveCount(0);
});

test('Admin console mobile viewport (390x844) has no horizontal overflow and wires ARIA tabpanel controls', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await attachFirebaseSimulators(page);

  await page.goto('/admin');
  await page.locator('#admin-email').fill('admin@gooddeedday.org.au');
  await page.locator('#admin-password').fill('simulated-admin-pass');
  await page.getByRole('button', { name: 'Sign In to Admin' }).click();
  await expect(page.getByText('Live Admin Console')).toBeVisible();

  const tabs = page.getByRole('tab');
  const tabCount = await tabs.count();
  expect(tabCount).toBe(6);

  for (let i = 0; i < tabCount; i++) {
    const tab = tabs.nth(i);
    await tab.click();
    const controlsId = await tab.getAttribute('aria-controls');
    expect(controlsId).toBeTruthy();
    const panel = page.locator(`#${controlsId}`);
    await expect(panel).toHaveAttribute('role', 'tabpanel');
    await expect(panel).toBeVisible();

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
  }
});
