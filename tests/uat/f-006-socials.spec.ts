import { expect, test } from '@playwright/test';

test('Socials nav link sits between Resources and Contact and Share Studio works end-to-end', async ({ page }) => {
  await page.goto('/');

  // 1. Verify nav bar order places Socials between Resources and Contact
  const navLinks = page.getByRole('navigation', { name: 'Main navigation' }).locator('a');
  const labels = await navLinks.allInnerTexts();
  const resourcesIdx = labels.indexOf('Resources');
  const socialsIdx = labels.indexOf('Socials');
  const contactIdx = labels.indexOf('Contact');

  expect(resourcesIdx).toBeGreaterThan(-1);
  expect(socialsIdx).toBe(resourcesIdx + 1);
  expect(contactIdx).toBe(socialsIdx + 1);

  // 2. Navigate to /socials and verify active nav state
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Socials' }).click();
  await expect(page).toHaveURL(/\/socials$/);
  await expect(
    page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Socials' })
  ).toHaveAttribute('aria-current', 'page');

  await expect(page.getByRole('heading', { name: /Done a good deed\?/i })).toBeVisible();
  await expect(page.getByText('Preview · Square 1080 × 1080')).toBeVisible();

  // 3. Switch designs (Teal -> Sunshine -> Bondi) and verify Facebook OG share URL updates to match
  const fbLink = page.getByRole('link', { name: 'Facebook' });
  await expect(fbLink).toHaveAttribute('href', /share%2Fteal\.html/);

  await page.getByRole('button', { name: /Sunshine/i }).click();
  await expect(page.getByRole('button', { name: /Sunshine/i })).toHaveAttribute('aria-pressed', 'true');
  await expect(fbLink).toHaveAttribute('href', /share%2Fcream\.html/);

  await page.getByRole('button', { name: /Bondi/i }).click();
  await expect(page.getByRole('button', { name: /Bondi/i })).toHaveAttribute('aria-pressed', 'true');
  await expect(fbLink).toHaveAttribute('href', /share%2Fbondi\.html/);

  await page.getByRole('button', { name: /Story/i }).click();
  await expect(page.getByText('Preview · Story 1080 × 1920')).toBeVisible();

  await page.getByRole('button', { name: /Link post/i }).click();
  await expect(page.getByText('Preview · Landscape 1200 × 630')).toBeVisible();

  // 4. Download image triggers PNG download with design & format name
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download image/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('good-deed-day-bondi-wide.png');

  // 5. Copy caption updates button label
  await page.getByRole('button', { name: /Copy caption/i }).click();
  await expect(page.getByRole('button', { name: /Caption copied/i })).toBeVisible();
});
