import { expect, test } from '@playwright/test';
import { attachFirebaseSimulators } from './helpers/firebaseSimulator';

test('HomePage hides Featured Video & PDF Pairs when empty and displays 3 horizontal side-by-side sets with adjusted backgrounds when configured (F-022)', async ({
  page,
}) => {
  await attachFirebaseSimulators(page);

  // 1. Default (0 configured pairs, Story shown in Admin) -> section hidden and Story stays section-ivory
  await page.goto('/admin');
  await page.locator('#admin-email').fill('admin@gooddeedday.org.au');
  await page.locator('#admin-password').fill('simulated-admin-pass');
  await page.getByRole('button', { name: 'Sign In to Admin' }).click();
  await expect(page.getByText('Live Admin Console')).toBeVisible();

  await page.getByLabel(/Show Homepage §03/i).check();
  await page.locator('#set-video-url').fill('https://youtu.be/k5OntrEz-zs');
  await page.getByRole('button', { name: 'Save & Publish changes' }).click();
  await expect(page.getByText('Published publicSnapshots/site-content.')).toBeVisible();

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  await expect(page.getByTestId('home-media-pairs-section')).toHaveCount(0);
  await expect(page.getByTestId('home-story-section')).toHaveClass(/section-ivory/);
  await expect(page.getByTestId('home-power-section')).toHaveClass(/section-white/);

  // 2. Configure 3 portrait video + PDF pairs in Admin
  await page.goto('/admin');
  await expect(page.getByText('Homepage Featured Video & PDF Sets')).toBeVisible();

  const samplePairs = [
    {
      video: 'https://www.youtube.com/shorts/KVvc57hjnTc',
      pdf: '/documents/RAA_Statement_of_Support_14_December.pdf',
      label: 'RAA Statement',
    },
    {
      video: 'https://www.youtube.com/shorts/5T2wWJ6v12k',
      pdf: '/documents/Good%20Deed%20Day%20%E2%80%93%20Foundational%20Vision%20and%20PurposeV4.pdf',
      label: 'Vision & Purpose',
    },
    {
      video: 'https://www.youtube.com/shorts/XOM_xOFbiQM',
      pdf: '/documents/Good%20Deed%20Day%20%E2%80%93%20The%20Story%20Behind%20the%20National%20Initiative%20%E2%80%93%20Michael%20J%20SmithV2.pdf',
      label: 'National Story',
    },
  ];

  for (let i = 0; i < samplePairs.length; i += 1) {
    await page.locator(`#set-media-pair-video-${i}`).fill(samplePairs[i].video);
    await page.locator(`#set-media-pair-pdf-${i}`).fill(samplePairs[i].pdf);
    await page.locator(`#set-media-pair-label-${i}`).fill(samplePairs[i].label);
  }

  await page.getByRole('button', { name: 'Save & Publish changes' }).click();
  await expect(page.getByText('Published publicSnapshots/site-content.')).toBeVisible();

  // 3. Verify Landing Page placement, horizontal 3-set layout, side-by-side video+PDF, and dynamic backgrounds
  await page.goto('/');

  const mediaSection = page.getByTestId('home-media-pairs-section');
  const storySection = page.getByTestId('home-story-section');
  const powerSection = page.getByTestId('home-power-section');
  const foundingHeading = page.getByRole('heading', { name: 'Founding Members' });
  const storyHeading = page.getByRole('heading', { name: 'The Good Deed Day Story' });

  await expect(mediaSection).toBeVisible();
  await expect(page.getByTestId('home-media-pairs-heading')).toHaveText('Featured Voices & Support Statements');
  await expect(mediaSection).toHaveClass(/section-ivory/);
  await expect(storySection).toHaveClass(/section-white/);
  await expect(powerSection).toHaveClass(/section-ivory/);

  const foundingBox = await foundingHeading.boundingBox();
  const mediaSectionBox = await mediaSection.boundingBox();
  const storyBox = await storyHeading.boundingBox();
  expect(foundingBox).not.toBeNull();
  expect(mediaSectionBox).not.toBeNull();
  expect(storyBox).not.toBeNull();
  expect(foundingBox!.y).toBeLessThan(mediaSectionBox!.y);
  expect(mediaSectionBox!.y).toBeLessThan(storyBox!.y);

  const pair0 = await page.getByTestId('home-media-pair-0').boundingBox();
  const pair1 = await page.getByTestId('home-media-pair-1').boundingBox();
  const pair2 = await page.getByTestId('home-media-pair-2').boundingBox();
  expect(pair0).not.toBeNull();
  expect(pair1).not.toBeNull();
  expect(pair2).not.toBeNull();

  // Stacked horizontally left-to-right on desktop
  expect(pair0!.x).toBeLessThan(pair1!.x);
  expect(pair1!.x).toBeLessThan(pair2!.x);
  expect(Math.abs(pair0!.y - pair1!.y)).toBeLessThan(20);
  expect(Math.abs(pair1!.y - pair2!.y)).toBeLessThan(20);

  // Portrait video and PDF side-by-side inside each set
  for (let i = 0; i < 3; i += 1) {
    const vBox = await page.getByTestId(`home-media-pair-video-${i}`).boundingBox();
    const pBox = await page.getByTestId(`home-media-pair-pdf-${i}`).boundingBox();
    expect(vBox).not.toBeNull();
    expect(pBox).not.toBeNull();
    expect(vBox!.x).toBeLessThan(pBox!.x);
    expect(Math.abs(vBox!.y - pBox!.y)).toBeLessThan(10);
  }

  // 4. Update section heading in Admin and verify custom heading renders on HomePage
  await page.goto('/admin');
  await page.locator('#set-media-pairs-heading').fill('Community Voices & Letters');
  await page.getByRole('button', { name: 'Save & Publish changes' }).click();
  await expect(page.getByText('Published publicSnapshots/site-content.')).toBeVisible();

  await page.goto('/');
  await expect(page.getByTestId('home-media-pairs-heading')).toHaveText('Community Voices & Letters');
});
