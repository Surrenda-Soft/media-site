import { expect, test } from '@playwright/test';
import { attachFirebaseSimulators } from './helpers/firebaseSimulator';

test('HomePage renders Light Up Australia and Statements of Support above We Have a Choice (F-018)', async ({
  page,
}) => {
  await attachFirebaseSimulators(page);

  // Publish one Statement of Support via Admin so Standing Together as a Nation renders
  await page.goto('/admin');
  await page.locator('#admin-email').fill('admin@gooddeedday.org.au');
  await page.locator('#admin-password').fill('simulated-admin-pass');
  await page.getByRole('button', { name: 'Sign In to Admin' }).click();
  await expect(page.getByText('Live Admin Console')).toBeVisible();

  await page.getByRole('tab', { name: 'Logos & Supporters' }).click();
  await page.locator('#stmt-name').fill('UAT Order Leader');
  await page.locator('#stmt-pos').fill('Community Leader');
  await page.locator('#stmt-org').fill('Good Deed Day');
  await page.locator('#stmt-text').fill('Standing together in light and goodness.');
  await page.locator('#stmt-status').selectOption('published');
  await page.getByRole('button', { name: 'Add Statement' }).click();
  await page.getByRole('button', { name: 'Save & Publish changes' }).click();
  await expect(page.getByText('Published publicSnapshots/site-content.')).toBeVisible();

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');

  const lightUpHeading = page.getByRole('heading', { name: 'Let the Light Grow Across Australia' });
  const statementsHeading = page.getByRole('heading', { name: 'Standing Together as a Nation' });
  const choiceHeading = page.getByRole('heading', { name: 'We Have a Choice' });

  await expect(lightUpHeading).toBeVisible();
  await expect(statementsHeading).toBeVisible();
  await expect(choiceHeading).toBeVisible();

  const lightUpBox = await lightUpHeading.boundingBox();
  const statementsBox = await statementsHeading.boundingBox();
  const choiceBox = await choiceHeading.boundingBox();

  expect(lightUpBox).not.toBeNull();
  expect(statementsBox).not.toBeNull();
  expect(choiceBox).not.toBeNull();

  expect(lightUpBox!.y).toBeLessThan(statementsBox!.y);
  expect(statementsBox!.y).toBeLessThan(choiceBox!.y);
});

test('HomePage renders Video 1 landscape top-center and Videos 2 & 3 portrait centered side-by-side underneath (F-019)', async ({
  page,
}) => {
  await attachFirebaseSimulators(page);

  await page.goto('/admin');
  await page.locator('#admin-email').fill('admin@gooddeedday.org.au');
  await page.locator('#admin-password').fill('simulated-admin-pass');
  await page.getByRole('button', { name: 'Sign In to Admin' }).click();
  await expect(page.getByText('Live Admin Console')).toBeVisible();

  await page.getByLabel(/Show Homepage §03/i).check();
  await page.locator('#set-video-url').fill('https://youtu.be/k50ntrEz-zs');
  await page.locator('#set-video-caption').fill('The Good Deed Day Story');
  await page.locator('#set-video-url-2').fill('https://www.youtube.com/shorts/KVvc57hjnTc');
  await page.locator('#set-video-caption-2').fill('Michael Britvan\nLine 2 support');
  await page.locator('#set-video-url-3').fill('https://www.youtube.com/shorts/XOM_xOFbiQM');
  await page.locator('#set-video-caption-3').fill('One Mitzvah\nThird video caption');

  await page.getByRole('button', { name: 'Save & Publish changes' }).click();
  await expect(page.getByText('Published publicSnapshots/site-content.')).toBeVisible();

  // Desktop layout: Video 1 top center, Videos 2 & 3 portrait side-by-side centered underneath
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');

  const topRow = page.getByTestId('story-video-top-row');
  const pairRow = page.getByTestId('story-video-portrait-pair');
  await expect(topRow).toBeVisible();
  await expect(pairRow).toBeVisible();

  await expect(topRow.getByText('The Good Deed Day Story', { exact: true })).toBeVisible();
  await expect(page.getByText(/Michael Britvan/)).toBeVisible();
  await expect(page.getByText(/Third video caption/)).toBeVisible();

  const topBox = await topRow.boundingBox();
  const pairBox = await pairRow.boundingBox();
  const frames = pairRow.locator('iframe');
  await expect(frames).toHaveCount(2);

  const box2 = await frames.nth(0).boundingBox();
  const box3 = await frames.nth(1).boundingBox();

  expect(topBox).not.toBeNull();
  expect(pairBox).not.toBeNull();
  expect(box2).not.toBeNull();
  expect(box3).not.toBeNull();

  // Top video sits above the portrait pair
  expect(topBox!.y + topBox!.height).toBeLessThan(pairBox!.y + 2);
  // Two portrait videos sit side-by-side on the same row
  expect(Math.abs(box2!.y - box3!.y)).toBeLessThan(12);
  expect(box2!.x).toBeLessThan(box3!.x);

  // Symmetrically centered within the portrait pair row
  const pairCenter = pairBox!.x + pairBox!.width / 2;
  const groupCenter = (box2!.x + (box3!.x + box3!.width)) / 2;
  expect(Math.abs(pairCenter - groupCenter)).toBeLessThan(8);

  // Mobile layout: portrait pair stacks vertically with no horizontal overflow
  await page.setViewportSize({ width: 390, height: 844 });
  const mBox2 = await frames.nth(0).boundingBox();
  const mBox3 = await frames.nth(1).boundingBox();
  expect(mBox2).not.toBeNull();
  expect(mBox3).not.toBeNull();
  expect(mBox3!.y).toBeGreaterThan(mBox2!.y + mBox2!.height - 2);

  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1
  );
  expect(hasOverflow).toBe(false);
});
