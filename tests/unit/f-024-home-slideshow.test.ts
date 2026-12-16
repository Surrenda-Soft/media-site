import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import {
  DEFAULT_HOME_SLIDESHOW_FOLDER_NAME,
  DEFAULT_HOME_SLIDESHOW_HEADING,
  DEFAULT_HOME_SLIDESHOW_INTERVAL_MS,
  DEFAULT_SETTINGS,
  nextSlideshowIndex,
  normalizeHomeSlideshowImages,
  resolveOneMitzvahSectionBg,
} from '../../src/services/campaignRepository.ts';

const ROOT_DIR = process.cwd();

test('Slideshow defaults and cyclic index math work as specified', () => {
  assert.equal(DEFAULT_HOME_SLIDESHOW_HEADING, 'Good Deed Day in Pictures');
  assert.equal(DEFAULT_HOME_SLIDESHOW_INTERVAL_MS, 3000);
  assert.equal(DEFAULT_HOME_SLIDESHOW_FOLDER_NAME, 'Good Deed Day - Media');
  assert.equal(DEFAULT_SETTINGS.showHomeSlideshow, false);
  assert.equal(DEFAULT_SETTINGS.homeSlideshowPreventDownload, true);

  assert.equal(nextSlideshowIndex(0, 3), 1);
  assert.equal(nextSlideshowIndex(1, 3), 2);
  assert.equal(nextSlideshowIndex(2, 3), 0);
  assert.equal(nextSlideshowIndex(0, 1), 0);
});

test('normalizeHomeSlideshowImages filters unsafe URLs and sorts by order', () => {
  const normalized = normalizeHomeSlideshowImages([
    { id: 'b', url: '/images/onemitzvah-live-preview.png', alt: 'Second', order: 2 },
    { id: 'bad', url: 'javascript:alert(1)', alt: 'Bad', order: 1 },
    { id: 'a', url: '/images/bondi-hero-with-logo-dropshadow.jpg', alt: 'First', order: 0 },
  ]);

  assert.equal(normalized.length, 2);
  assert.equal(normalized[0].id, 'a');
  assert.equal(normalized[1].id, 'b');
});

test('resolveOneMitzvahSectionBg alternates with slideshow visibility', () => {
  assert.equal(resolveOneMitzvahSectionBg(false), 'section-ivory');
  assert.equal(resolveOneMitzvahSectionBg(true), 'section-white');
});

test('HomePage places MediaSlideshowSection directly above OneMitzvah and AdminPage exposes Drive controls', () => {
  const homeSource = fs.readFileSync(path.join(ROOT_DIR, 'src', 'pages', 'HomePage.tsx'), 'utf8');
  const slideshowIdx = homeSource.indexOf('<MediaSlideshowSection');
  const oneMitzvahIdx = homeSource.indexOf('data-testid="home-onemitzvah-section"');

  assert.ok(slideshowIdx !== -1, 'HomePage must render MediaSlideshowSection');
  assert.ok(oneMitzvahIdx > slideshowIdx, 'MediaSlideshowSection must appear above OneMitzvah');

  const slideshowSource = fs.readFileSync(
    path.join(ROOT_DIR, 'src', 'components', 'MediaSlideshowSection.tsx'),
    'utf8'
  );
  assert.ok(slideshowSource.includes('slideshow-shield'));
  assert.ok(slideshowSource.includes('onContextMenu'));
  assert.ok(slideshowSource.includes('draggable={!preventDownload}'));

  const adminSource = fs.readFileSync(path.join(ROOT_DIR, 'src', 'pages', 'AdminPage.tsx'), 'utf8');
  assert.ok(adminSource.includes('Homepage Photo Slideshow (Google Drive)'));
  assert.ok(adminSource.includes('Sync from Google Drive Now'));
  assert.ok(adminSource.includes('set-slideshow-folder-name'));

  const mediaSource = fs.readFileSync(path.join(ROOT_DIR, 'src', 'pages', 'MediaPage.tsx'), 'utf8');
  const mediaEnqIdx = mediaSource.indexOf('Send Media Enquiry');
  const mediaSlideshowIdx = mediaSource.indexOf('media-slideshow-section');
  assert.ok(mediaEnqIdx !== -1 && mediaSlideshowIdx > mediaEnqIdx, 'MediaPage places slideshow after Media Enquiries');

  const socialsSource = fs.readFileSync(path.join(ROOT_DIR, 'src', 'pages', 'SocialsPage.tsx'), 'utf8');
  const passItOnIdx = socialsSource.indexOf('Pass it on');
  const socialsSlideshowIdx = socialsSource.indexOf('socials-slideshow-section');
  assert.ok(passItOnIdx !== -1 && socialsSlideshowIdx > passItOnIdx, 'SocialsPage places slideshow after tips section');
});
