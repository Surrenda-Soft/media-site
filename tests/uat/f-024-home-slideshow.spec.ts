import { expect, test } from '@playwright/test';
import { attachFirebaseSimulators } from './helpers/firebaseSimulator';

test('HomePage hides slideshow when empty/disabled and renders cyclic R->L download-deterred slideshow above OneMitzvah when configured (F-024)', async ({
  page,
}) => {
  await attachFirebaseSimulators(page);

  // 1. Default state: slideshow hidden, OneMitzvah keeps section-ivory
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await expect(page.getByTestId('home-slideshow-section')).toHaveCount(0);
  await expect(page.getByTestId('home-onemitzvah-section')).toHaveClass(/section-ivory/);

  // 2. Configure slideshow in Admin Settings (2 slides + enabled + prevent download)
  await page.goto('/admin');
  await page.locator('#admin-email').fill('admin@gooddeedday.org.au');
  await page.locator('#admin-password').fill('simulated-admin-pass');
  await page.getByRole('button', { name: 'Sign In to Admin' }).click();
  await expect(page.getByText('Live Admin Console')).toBeVisible();

  await page.locator('#set-slideshow-enabled').check();
  await page.locator('#set-slideshow-heading').fill('Good Deed Day Gallery');
  await page.locator('#set-slideshow-new-url').fill('/images/bondi-hero-with-logo-dropshadow.jpg');
  await page.locator('#set-slideshow-new-alt').fill('Bondi Beach Sunrise');
  await page.getByRole('button', { name: 'Add Slide' }).click();

  await page.locator('#set-slideshow-new-url').fill('/images/onemitzvah-live-preview.png');
  await page.locator('#set-slideshow-new-alt').fill('Community Action');
  await page.getByRole('button', { name: 'Add Slide' }).click();

  await page.getByRole('button', { name: 'Save & Publish changes' }).click();
  await expect(page.getByText('Published publicSnapshots/site-content.')).toBeVisible();

  // 3. Verify HomePage placement above OneMitzvah, background adjustment, download deterrence, and 3s cyclic R->L progression
  await page.mouse.move(0, 0);
  await page.goto('/');

  const slideshowSection = page.getByTestId('home-slideshow-section');
  const oneMitzvahSection = page.getByTestId('home-onemitzvah-section');
  await expect(slideshowSection).toBeVisible();
  await expect(page.getByTestId('home-slideshow-heading')).toHaveText('Good Deed Day Gallery');
  await expect(slideshowSection).toHaveClass(/section-ivory/);
  await expect(oneMitzvahSection).toHaveClass(/section-white/);

  const slideshowBox = await slideshowSection.boundingBox();
  const oneMitzvahBox = await oneMitzvahSection.boundingBox();
  expect(slideshowBox).not.toBeNull();
  expect(oneMitzvahBox).not.toBeNull();
  expect(slideshowBox!.y).toBeLessThan(oneMitzvahBox!.y);

  // Download deterrence checks: shield overlay present, draggable=false, contextmenu prevented
  const shield = page.getByTestId('slideshow-shield');
  await expect(shield).toBeVisible();
  await expect(slideshowSection.locator('img').first()).toHaveAttribute('draggable', 'false');

  const contextMenuPrevented = await shield.evaluate((el) => {
    const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    return !el.dispatchEvent(ev);
  });
  expect(contextMenuPrevented).toBe(true);

  // 3-second cyclic R->L auto-advance: starts at index 0, advances to 1 within ~3.5s, wraps back to 0
  const track = page.getByTestId('slideshow-track');
  await expect(track).toHaveAttribute('data-active-index', '0');
  await expect(track).toHaveAttribute('data-active-index', '1', { timeout: 5000 });
  await expect(track).toHaveAttribute('data-active-index', '0', { timeout: 5000 });

  // 4. Verify MediaPage and SocialsPage render the same slideshow as their last section above footer
  await page.goto('/media');
  const mediaSlideshow = page.getByTestId('media-slideshow-section');
  await expect(mediaSlideshow).toBeVisible();
  await expect(mediaSlideshow).toHaveClass(/section-white/);
  const mediaEnquiriesBox = await page.getByRole('heading', { name: 'Media Enquiries' }).boundingBox();
  const mediaSlideshowBox = await mediaSlideshow.boundingBox();
  const mediaFooterBox = await page.locator('footer').boundingBox();
  expect(mediaEnquiriesBox!.y).toBeLessThan(mediaSlideshowBox!.y);
  expect(mediaSlideshowBox!.y).toBeLessThan(mediaFooterBox!.y);

  await page.goto('/socials');
  const socialsSlideshow = page.getByTestId('socials-slideshow-section');
  await expect(socialsSlideshow).toBeVisible();
  await expect(socialsSlideshow).toHaveClass(/section-ivory/);
  const tipsBox = await page.getByRole('heading', { name: 'Pass it on' }).boundingBox();
  const socialsSlideshowBox = await socialsSlideshow.boundingBox();
  const socialsFooterBox = await page.locator('footer').boundingBox();
  expect(tipsBox!.y).toBeLessThan(socialsSlideshowBox!.y);
  expect(socialsSlideshowBox!.y).toBeLessThan(socialsFooterBox!.y);
});
