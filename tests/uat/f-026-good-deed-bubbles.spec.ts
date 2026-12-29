import { expect, test } from '@playwright/test';
import { attachFirebaseSimulators } from './helpers/firebaseSimulator';

for (const route of ['/', '/light-up-australia'] as const) {
  test(`Flying good deed thought bubbles render below Recent Good Deeds on ${route} (F-026)`, async ({
    page,
  }) => {
    await attachFirebaseSimulators(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(route);

    const recentHeading = page.getByRole('heading', { name: 'Recent Good Deeds Logged Across Australia' });
    const bubblesSection = page.getByTestId('good-deed-bubbles-section');
    const spotlight = page.getByTestId('good-deed-spotlight');
    const counter = page.getByTestId('good-deed-spotlight-counter');
    const stage = page.getByTestId('good-deed-bubbles-stage');

    await expect(recentHeading).toBeVisible();
    await expect(bubblesSection).toBeVisible();

    const recentBox = await recentHeading.boundingBox();
    const sectionBox = await bubblesSection.boundingBox();
    expect(recentBox).not.toBeNull();
    expect(sectionBox).not.toBeNull();
    expect(recentBox!.y).toBeLessThan(sectionBox!.y);

    // Spotlight starts on the Bentleigh coffee deed matching the reference screenshot
    await expect(spotlight).toContainText(/Generosity/i);
    await expect(spotlight).toContainText('Went to my local small business and bought 6 strangers a coffee!');
    await expect(spotlight).toContainText('Bentleigh, VIC');
    await expect(counter).toHaveText('1 / 40');

    // Circular arrow navigation
    await bubblesSection.getByRole('button', { name: 'Next good deed' }).click();
    await expect(counter).toHaveText('2 / 40');
    await expect(spotlight).toContainText('Maroubra, NSW');

    await bubblesSection.getByRole('button', { name: 'Previous good deed' }).click();
    await expect(counter).toHaveText('1 / 40');
    await expect(spotlight).toContainText('Bentleigh, VIC');

    // Pause / Play toggle
    await bubblesSection.getByRole('button', { name: 'Pause bubbles' }).click();
    const playBtn = bubblesSection.getByRole('button', { name: 'Play bubbles' });
    await expect(playBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(stage).toHaveClass(/gdd-bubbles-paused/);

    await playBtn.click();
    await expect(bubblesSection.getByRole('button', { name: 'Pause bubbles' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );

    // Bubbles are large enough to read comfortably
    const firstBubble = page.getByTestId('good-deed-bubble').first();
    const bubbleMetrics = await firstBubble.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const quoteEl = el.querySelector('.gdd-bubble-quote');
      const fontSize = quoteEl ? parseFloat(window.getComputedStyle(quoteEl).fontSize) : 0;
      return { width: rect.width, fontSize };
    });
    expect(bubbleMetrics.width).toBeGreaterThanOrEqual(280);
    expect(bubbleMetrics.fontSize).toBeGreaterThanOrEqual(15);

    // Clicking a floating bubble selects it in the spotlight
    const blacktownBubble = page.getByTestId('good-deed-bubble').filter({ hasText: 'Blacktown, NSW' });
    await blacktownBubble.click({ force: true });
    await expect(spotlight).toContainText('Blacktown, NSW');
    await expect(spotlight).toContainText('Challah we made at the Bondi Synagogue');

    // Mobile viewport has zero horizontal page overflow
    await page.setViewportSize({ width: 390, height: 844 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasOverflow).toBe(false);
  });
}
