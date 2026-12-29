import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  CURATED_GOOD_DEEDS,
  getBubbleMotionProfile,
  splitBubbleLanes,
  stepSpotlightIndex,
} from '../../src/data/curatedGoodDeeds.ts';
import { GOOD_DEED_CATEGORIES } from '../../src/types/campaign.ts';

test('CURATED_GOOD_DEEDS contains all 40 spreadsheet deeds with valid categories and verbatim highlights', () => {
  assert.equal(CURATED_GOOD_DEEDS.length, 40);
  const validCategories = new Set<string>(GOOD_DEED_CATEGORIES);
  const ids = new Set<string>();

  for (const item of CURATED_GOOD_DEEDS) {
    assert.ok(item.id.trim().length > 0);
    assert.equal(ids.has(item.id), false, `Duplicate id: ${item.id}`);
    ids.add(item.id);
    assert.ok(validCategories.has(item.deedType), `Invalid category: ${item.deedType}`);
    assert.ok(item.comment.trim().length > 0, `Empty comment for ${item.id}`);
    assert.ok(item.location.trim().length > 0, `Empty location for ${item.id}`);
  }

  assert.equal(CURATED_GOOD_DEEDS[0].location, 'Bentleigh, VIC');
  assert.equal(CURATED_GOOD_DEEDS[0].deedType, 'Generosity');
  assert.equal(CURATED_GOOD_DEEDS[0].comment, 'Went to my local small business and bought 6 strangers a coffee!');

  assert.equal(CURATED_GOOD_DEEDS[1].location, 'Maroubra, NSW');
  assert.ok(CURATED_GOOD_DEEDS[1].comment.includes('A complement that meant alot to someone :)'));

  const blacktown = CURATED_GOOD_DEEDS.find((d) => d.location === 'Blacktown, NSW');
  assert.ok(blacktown);
  assert.equal(blacktown.deedType, 'Community service');
  assert.ok(blacktown.comment.includes('Challah we made at the Bondi Synagogue'));
});

test('splitBubbleLanes divides 40 deeds evenly into two 20-item lanes preserving all unique ids', () => {
  const [laneA, laneB] = splitBubbleLanes(CURATED_GOOD_DEEDS);
  assert.equal(laneA.length, 20);
  assert.equal(laneB.length, 20);

  const combinedIds = new Set([...laneA, ...laneB].map((item) => item.id));
  assert.equal(combinedIds.size, 40);
});

test('stepSpotlightIndex wraps cyclically forward/backward and handles empty list', () => {
  assert.equal(stepSpotlightIndex(0, -1, 40), 39);
  assert.equal(stepSpotlightIndex(39, 1, 40), 0);
  assert.equal(stepSpotlightIndex(0, 1, 40), 1);
  assert.equal(stepSpotlightIndex(5, -1, 40), 4);
  assert.equal(stepSpotlightIndex(3, 1, 0), 0);
});

test('HomePage and LightUpAustraliaPage place GoodDeedBubblesSection below Recent Good Deeds with required styling', () => {
  const homeSource = fs.readFileSync(path.resolve('src/pages/HomePage.tsx'), 'utf8');
  const mapPageSource = fs.readFileSync(path.resolve('src/pages/LightUpAustraliaPage.tsx'), 'utf8');
  const componentSource = fs.readFileSync(path.resolve('src/components/GoodDeedBubblesSection.tsx'), 'utf8');

  const homeMapIdx = homeSource.indexOf('<AustraliaMap compact showRecentDeeds />');
  const homeBubblesIdx = homeSource.indexOf('<GoodDeedBubblesSection />');
  const homeStatementsIdx = homeSource.indexOf('SECTION 08 — STATEMENTS OF SUPPORT');
  assert.ok(homeMapIdx !== -1 && homeBubblesIdx > homeMapIdx);
  assert.ok(homeStatementsIdx > homeBubblesIdx);

  const pageMapIdx = mapPageSource.indexOf('showRecentDeeds');
  const pageBubblesIdx = mapPageSource.indexOf('<GoodDeedBubblesSection />');
  const pageBannerIdx = mapPageSource.indexOf('One Good Deed. One Point of Light.');
  assert.ok(pageMapIdx !== -1 && pageBubblesIdx > pageMapIdx);
  assert.ok(pageBannerIdx > pageBubblesIdx);

  assert.ok(componentSource.includes('MapPinIcon'));
  assert.ok(componentSource.includes('ChevronRightIcon'));
  assert.ok(componentSource.includes('prefers-reduced-motion'));
  assert.ok(componentSource.includes('gdd-thought-tail'));
  assert.ok(componentSource.includes('gdd-thought-cloud-svg'));
  assert.ok(componentSource.includes('gdd-thought-sparkle'));
  assert.ok(componentSource.includes('#FFF0C6'));
  assert.ok(componentSource.includes('non-scaling-stroke'));
  assert.ok(componentSource.includes('gddBubbleDriftLeft'));
  assert.ok(componentSource.includes('gddBubbleDriftRight'));
  assert.ok(componentSource.includes('gddBubbleWave'));
  assert.ok(componentSource.includes('--gdd-wave-amp'));
  assert.ok(componentSource.includes('.gdd-bubbles-track:has(.gdd-thought-bubble:hover)'));
  assert.ok(!componentSource.includes('.gdd-bubbles-stage:hover'));
  assert.ok(!componentSource.includes('role="status"'));
});

test('getBubbleMotionProfile stays bounded, deterministic, seed-sensitive, and varies across bubbles', () => {
  const durations = new Set<number>();
  const amps = new Set<number>();

  CURATED_GOOD_DEEDS.forEach((item, idx) => {
    const profile = getBubbleMotionProfile(item.id, idx, 42);
    assert.ok(profile.waveAmpPx >= 14 && profile.waveAmpPx <= 26, `amp out of range: ${profile.waveAmpPx}`);
    assert.ok(
      profile.baselineOffsetPx >= -10 && profile.baselineOffsetPx <= 10,
      `baseline out of range: ${profile.baselineOffsetPx}`
    );
    assert.ok(
      Math.abs(profile.waveTiltDeg) >= 0.8 && Math.abs(profile.waveTiltDeg) <= 2.0,
      `tilt out of range: ${profile.waveTiltDeg}`
    );
    assert.ok(
      profile.waveDurationSec >= 4.6 && profile.waveDurationSec <= 7.4,
      `duration out of range: ${profile.waveDurationSec}`
    );
    assert.ok(
      profile.waveDelaySec >= -7.2 && profile.waveDelaySec <= -0.2,
      `delay out of range: ${profile.waveDelaySec}`
    );
    durations.add(profile.waveDurationSec);
    amps.add(profile.waveAmpPx);
  });

  assert.ok(durations.size > 10, 'Expected varied wave durations across 40 bubbles');
  assert.ok(amps.size > 10, 'Expected varied wave amplitudes across 40 bubbles');

  // Deterministic for identical inputs
  assert.deepEqual(getBubbleMotionProfile('deed-01', 0, 123), getBubbleMotionProfile('deed-01', 0, 123));
  // Varies when seed changes
  assert.notDeepEqual(getBubbleMotionProfile('deed-01', 0, 123), getBubbleMotionProfile('deed-01', 0, 999));
});
