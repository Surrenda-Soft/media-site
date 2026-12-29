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

    // Opposite drift directions and bubble-only hover pause
    const trackA = page.getByTestId('good-deed-track-a');
    const trackB = page.getByTestId('good-deed-track-b');
    const trackAAnim = await trackA.evaluate((el) => getComputedStyle(el).animationName);
    const trackBAnim = await trackB.evaluate((el) => getComputedStyle(el).animationName);
    expect(trackAAnim).toBe('gddBubbleDriftLeft');
    expect(trackBAnim).toBe('gddBubbleDriftRight');

    // Hovering empty space in the section does NOT pause the tracks
    await bubblesSection.getByRole('heading', { name: 'Stories Behind the Lights' }).hover();
    expect(await trackA.evaluate((el) => getComputedStyle(el).animationPlayState)).toBe('running');
    expect(await trackB.evaluate((el) => getComputedStyle(el).animationPlayState)).toBe('running');

    // Hovering directly over a bubble in lane A pauses only lane A (lane B keeps flying)
    const firstBubble = page.getByTestId('good-deed-bubble').first();
    await firstBubble.hover({ force: true });
    expect(await trackA.evaluate((el) => getComputedStyle(el).animationPlayState)).toBe('paused');
    expect(await trackB.evaluate((el) => getComputedStyle(el).animationPlayState)).toBe('running');

    // Bubbles are large enough to read comfortably
    const bubbleMetrics = await firstBubble.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const quoteEl = el.querySelector('.gdd-bubble-quote');
      const fontSize = quoteEl ? parseFloat(window.getComputedStyle(quoteEl).fontSize) : 0;
      return { width: rect.width, fontSize };
    });
    expect(bubbleMetrics.width).toBeGreaterThanOrEqual(280);
    expect(bubbleMetrics.fontSize).toBeGreaterThanOrEqual(15);

    // Wave motion runs with varied randomized durations/delays per bubble
    const laneASlots = trackA.locator('.gdd-bubble-slot');
    const slotMetrics = await laneASlots.evaluateAll((els) =>
      els.slice(0, 5).map((el) => {
        const cs = getComputedStyle(el);
        return {
          animationName: cs.animationName,
          animationDuration: cs.animationDuration,
          animationDelay: cs.animationDelay,
        };
      })
    );
    for (const m of slotMetrics) {
      expect(m.animationName).toBe('gddBubbleWave');
    }
    expect(new Set(slotMetrics.map((m) => m.animationDuration)).size).toBeGreaterThan(1);

    // Pause both tracks cleanly so geometric clearance measurements are rock-solid
    await bubblesSection.getByRole('button', { name: 'Pause bubbles' }).click();
    const measureClearance = async (locator: ReturnType<typeof page.locator>) =>
      locator.evaluate((el) => {
        const svg = el.querySelector('.gdd-thought-cloud-svg');
        const inner = el.querySelector('.gdd-bubble-inner');
        if (!svg || !inner) return null;
        const s = svg.getBoundingClientRect();
        const i = inner.getBoundingClientRect();
        return {
          left: i.left - s.left,
          right: s.right - i.right,
          top: i.top - s.top,
          bottom: s.bottom - i.bottom,
          svgLeft: s.left,
          svgRight: s.right,
        };
      });

    const firstClearance = await measureClearance(firstBubble);
    expect(firstClearance).not.toBeNull();
    expect(firstClearance!.left).toBeGreaterThanOrEqual(38);
    expect(firstClearance!.right).toBeGreaterThanOrEqual(38);
    expect(firstClearance!.top).toBeGreaterThanOrEqual(28);
    expect(firstClearance!.bottom).toBeGreaterThanOrEqual(28);

    // Adjacent clouds in Lane A must not overlap horizontally
    const secondBubbleInLaneA = trackA.getByTestId('good-deed-bubble').nth(1);
    const secondClearance = await measureClearance(secondBubbleInLaneA);
    expect(secondClearance).not.toBeNull();
    expect(firstClearance!.svgRight).toBeLessThanOrEqual(secondClearance!.svgLeft);

    // Longest bubble (Blacktown, NSW Challah) also keeps full inner clearance
    const blacktownBubble = page.getByTestId('good-deed-bubble').filter({ hasText: 'Blacktown, NSW' });
    const blacktownClearance = await measureClearance(blacktownBubble);
    expect(blacktownClearance).not.toBeNull();
    expect(blacktownClearance!.left).toBeGreaterThanOrEqual(38);
    expect(blacktownClearance!.right).toBeGreaterThanOrEqual(38);
    expect(blacktownClearance!.top).toBeGreaterThanOrEqual(28);
    expect(blacktownClearance!.bottom).toBeGreaterThanOrEqual(28);

    // Clicking a floating bubble selects it in the spotlight
    await blacktownBubble.click({ force: true });
    await expect(spotlight).toContainText('Blacktown, NSW');
    await expect(spotlight).toContainText('Challah we made at the Bondi Synagogue');

    // Resume before mobile check
    await bubblesSection.getByRole('button', { name: 'Play bubbles' }).click();

    // Mobile viewport has zero horizontal page overflow
    await page.setViewportSize({ width: 390, height: 844 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasOverflow).toBe(false);
  });
}
