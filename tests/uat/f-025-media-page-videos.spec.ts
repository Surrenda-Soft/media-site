import { expect, test } from '@playwright/test';
import { attachFirebaseSimulators } from './helpers/firebaseSimulator';

test('MediaPage hides videos when empty and renders 2-per-row YouTube videos above the photo slideshow when configured (F-025)', async ({
  page,
}) => {
  await attachFirebaseSimulators(page);

  // 1. Default state: Media videos hidden
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/media');
  await expect(page.getByTestId('media-videos-section')).toHaveCount(0);

  // 2. Configure 4 YouTube videos (2 rows of 2) + photo slideshow in Admin Settings
  await page.goto('/admin');
  await page.locator('#admin-email').fill('admin@gooddeedday.org.au');
  await page.locator('#admin-password').fill('simulated-admin-pass');
  await page.getByRole('button', { name: 'Sign In to Admin' }).click();
  await expect(page.getByText('Live Admin Console')).toBeVisible();

  await page.locator('#set-slideshow-enabled').check();
  await page.locator('#set-slideshow-new-url').fill('/images/bondi-hero-with-logo-dropshadow.jpg');
  await page.getByRole('button', { name: 'Add Slide' }).click();

  await page.locator('#set-media-videos-heading').fill('Campaign Highlights');
  const videos = [
    { url: 'https://youtu.be/k5OntrEz-zs', caption: 'Video 1 — Story' },
    { url: 'https://www.youtube.com/watch?v=5T2wWJ6v12k', caption: 'Video 2 — Message' },
    { url: 'https://www.youtube.com/shorts/KVvc57hjnTc', caption: 'Video 3 — Matilda' },
    { url: 'https://www.youtube.com/shorts/XOM_xOFbiQM', caption: 'Video 4 — OneMitzvah' },
  ];
  for (let i = 0; i < videos.length; i += 1) {
    await page.locator(`#set-media-video-url-${i}`).fill(videos[i].url);
    await page.locator(`#set-media-video-caption-${i}`).fill(videos[i].caption);
  }

  await page.getByRole('button', { name: 'Save & Publish changes' }).click();
  await expect(page.getByText('Published publicSnapshots/site-content.')).toBeVisible();

  // 3. Verify MediaPage placement above slideshow, alternating backgrounds, and 2-per-row geometry
  await page.goto('/media');
  const videosSection = page.getByTestId('media-videos-section');
  const slideshowSection = page.getByTestId('media-slideshow-section');
  await expect(videosSection).toBeVisible();
  await expect(slideshowSection).toBeVisible();

  await expect(page.getByTestId('media-videos-heading')).toHaveText('Campaign Highlights');
  await expect(videosSection).toHaveClass(/section-white/);
  await expect(slideshowSection).toHaveClass(/section-ivory/);

  const enquiriesBox = await page.getByRole('heading', { name: 'Media Enquiries' }).boundingBox();
  const videosBox = await videosSection.boundingBox();
  const slideshowBox = await slideshowSection.boundingBox();
  expect(enquiriesBox!.y).toBeLessThan(videosBox!.y);
  expect(videosBox!.y).toBeLessThan(slideshowBox!.y);

  // 2 videos per row across 2 rows
  const v0 = await page.getByTestId('media-video-item-0').boundingBox();
  const v1 = await page.getByTestId('media-video-item-1').boundingBox();
  const v2 = await page.getByTestId('media-video-item-2').boundingBox();
  const v3 = await page.getByTestId('media-video-item-3').boundingBox();
  expect(v0!.x).toBeLessThan(v1!.x);
  expect(Math.abs(v0!.y - v1!.y)).toBeLessThan(20);
  expect(v2!.x).toBeLessThan(v3!.x);
  expect(Math.abs(v2!.y - v3!.y)).toBeLessThan(20);
  expect(v0!.y).toBeLessThan(v2!.y);
});
