import { expect, test } from '@playwright/test';
import { attachFirebaseSimulators } from './helpers/firebaseSimulator';

test('Admin Good Deeds moderation and Contact Enquiries end-to-end flow', async ({ page }) => {
  await attachFirebaseSimulators(page);

  // 1. Public visitor submits a Good Deed on /light-up-australia
  await page.goto('/light-up-australia');
  await page.getByRole('button', { name: /Log My Good Deed & Light Up Australia/i }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.locator('#deed-location').fill('Bondi 2026');
  await dialog.locator('#deed-desc').fill('Helped a neighbour carry groceries');
  await dialog.getByRole('button', { name: /Log My Good Deed & Light Up Australia/i }).click();
  await expect(dialog.getByText('Thank you for being the light!')).toBeVisible();
  await dialog.getByRole('button', { name: 'Close & View Map' }).click();

  // 2. Public visitor submits a Leader Statement of Support on /supportus-today-gdday
  await page.goto('/supportus-today-gdday?type=leader');
  await page.locator('#support-leader-name').fill('UAT Community Leader');
  await page.locator('#support-leader-email').fill('leader@example.org.au');
  await page.locator('#support-leader-org').fill('Bondi Kindness Network');
  await page.locator('#support-leader-position').fill('Coordinator');
  await page.locator('#support-leader-statement').fill('Kindness builds stronger neighbourhoods across Australia.');
  await page.locator('#support-leader-notes').fill('We would love to host a local gathering.');
  await page.getByRole('checkbox', { name: /I consent to the/i }).check();
  await page.getByRole('button', { name: 'Submit Statement of Support' }).click();
  await expect(page.getByText('Thank you for submitting your Statement of Support.')).toBeVisible();

  // 2b. Public visitor submits a regular general enquiry on /contact
  await page.goto('/contact');
  await page.locator('#contact-name').fill('General UAT Visitor');
  await page.locator('#contact-email').fill('visitor@example.org.au');
  await page.locator('#contact-message').fill('Could you please share more details about participating?');
  await page.getByRole('checkbox', { name: /I consent to the/i }).check();
  await page.getByRole('button', { name: 'Send Enquiry' }).click();
  await expect(page.getByText('Thank you for connecting with Good Deed Day.')).toBeVisible();

  // 3. Admin signs in and checks Good Deeds & Enquiries tabs
  await page.goto('/admin');
  await page.locator('#admin-email').fill('admin@gooddeedday.org.au');
  await page.locator('#admin-password').fill('simulated-admin-pass');
  await page.getByRole('button', { name: 'Sign In to Admin' }).click();
  await expect(page.getByText('Live Admin Console')).toBeVisible();

  // Tab 5: Good Deeds moderation
  await page.getByRole('tab', { name: 'Good Deeds' }).click();
  await expect(page.getByText('Bondi, NSW 2026')).toBeVisible();
  await expect(page.getByText(/Helped a neighbour carry groceries/)).toBeVisible();

  // Hide the deed and verify map/feed updates
  const hidePatch = page.waitForResponse(
    (r) => r.url().includes('/documents/goodDeeds/') && r.request().method() === 'PATCH'
  );
  await page.getByRole('button', { name: 'Hide', exact: true }).click();
  await hidePatch;
  await expect(page.getByText('hidden', { exact: true })).toBeVisible();

  await page.goto('/');
  await expect(
    page.getByText('No good deeds logged yet — be the first to log a good deed and light up your community.')
  ).toBeVisible();
  await expect(page.getByText('Bondi, NSW 2026')).toHaveCount(0);

  await page.goto('/light-up-australia');
  await expect(
    page.getByText('No good deeds logged yet — be the first to log a good deed and light up your community.')
  ).toBeVisible();

  // Return to Admin, Approve the deed, verify restored on / and /light-up-australia
  await page.goto('/admin');
  await page.getByRole('tab', { name: 'Good Deeds' }).click();
  const approvePatch = page.waitForResponse(
    (r) => r.url().includes('/documents/goodDeeds/') && r.request().method() === 'PATCH'
  );
  await page.getByRole('button', { name: 'Approve', exact: true }).click();
  await approvePatch;
  await expect(page.getByText('approved', { exact: true })).toBeVisible();

  await page.goto('/');
  await expect(page.getByText('Bondi, NSW 2026').first()).toBeVisible();

  await page.goto('/light-up-australia');
  await expect(page.getByText('Bondi, NSW 2026').first()).toBeVisible();

  // Return to Admin, permanently Delete the deed via the alertdialog modal, verify / and /light-up-australia
  await page.goto('/admin');
  await page.getByRole('tab', { name: 'Good Deeds' }).click();
  await page.getByRole('button', { name: /Delete deed in .*2026/i }).click();
  const confirmDialog = page.getByRole('alertdialog');
  await expect(confirmDialog).toBeVisible();
  await confirmDialog.getByRole('button', { name: 'Confirm Delete' }).click();
  await expect(page.getByText('No good deeds submitted yet.')).toBeVisible();

  await page.goto('/');
  await expect(
    page.getByText('No good deeds logged yet — be the first to log a good deed and light up your community.')
  ).toBeVisible();
  await expect(page.getByText('Bondi, NSW 2026')).toHaveCount(0);

  await page.goto('/light-up-australia');
  await expect(
    page.getByText('No good deeds logged yet — be the first to log a good deed and light up your community.')
  ).toBeVisible();

  // Tab 6: Enquiries — verify regular contact enquiry, Leader Statement, Reply via Email + Promote to Draft Statement
  await page.goto('/admin');
  await page.getByRole('tab', { name: 'Enquiries' }).click();
  await expect(page.getByText('General UAT Visitor')).toBeVisible();
  await expect(page.getByText('visitor@example.org.au')).toBeVisible();
  await expect(page.getByText('Could you please share more details about participating?')).toBeVisible();

  await expect(page.getByText('UAT Community Leader')).toBeVisible();
  await expect(page.getByText('leader@example.org.au')).toBeVisible();
  await expect(page.getByText('Coordinator · Bondi Kindness Network')).toBeVisible();
  await expect(page.getByText('We would love to host a local gathering.')).toBeVisible();

  const leaderEnquiryCard = page.locator('strong', { hasText: /^UAT Community Leader$/ }).locator('xpath=ancestor::div[2]');
  const replyLink = leaderEnquiryCard.getByRole('link', { name: 'Reply via Email' });
  await expect(replyLink).toHaveAttribute('href', /^mailto:leader@example\.org\.au\?/);

  await page.getByRole('button', { name: 'Promote to Draft Statement' }).click();

  // Verify the promoted draft statement appears in Tab 2 (Logos & Supporters), Publish it, and verify on HomePage §08
  await page.getByRole('tab', { name: 'Logos & Supporters' }).click();
  await expect(page.getByText('UAT Community Leader', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Coordinator · Bondi Kindness Network').first()).toBeVisible();

  const promotedStmtRow = page.locator('strong', { hasText: /^UAT Community Leader$/ }).locator('xpath=ancestor::div[2]');
  await promotedStmtRow.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(promotedStmtRow.getByText('published', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Save & Publish changes' }).click();
  await expect(page.getByText('Published publicSnapshots/site-content.')).toBeVisible();

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Standing Together as a Nation' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'UAT Community Leader' })).toBeVisible();
  await expect(page.getByText('Coordinator · Bondi Kindness Network')).toBeVisible();
  await expect(page.getByText('Kindness builds stronger neighbourhoods across Australia.')).toBeVisible();
});
