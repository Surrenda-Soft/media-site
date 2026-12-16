import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import {
  DEFAULT_MEDIA_PAGE_VIDEOS_HEADING,
  DEFAULT_SETTINGS,
  MEDIA_PAGE_VIDEO_SLOT_COUNT,
  normalizeMediaPageVideos,
  resolveMediaPageBottomBgs,
  resolveMediaPageVideosHeading,
} from '../../src/services/campaignRepository.ts';

const ROOT_DIR = process.cwd();

test('normalizeMediaPageVideos returns 8 slots (4 rows x 2 videos) and DEFAULT_SETTINGS starts empty', () => {
  assert.equal(MEDIA_PAGE_VIDEO_SLOT_COUNT, 8);
  assert.equal(DEFAULT_MEDIA_PAGE_VIDEOS_HEADING, 'Campaign Videos');
  assert.equal(DEFAULT_SETTINGS.mediaPageVideos?.length, 8);

  const normalized = normalizeMediaPageVideos([
    { url: 'https://youtu.be/k5OntrEz-zs', caption: 'Video One' },
    { url: 'https://www.youtube.com/shorts/KVvc57hjnTc' },
  ]);
  assert.equal(normalized.length, 8);
  assert.equal(normalized[0].url, 'https://youtu.be/k5OntrEz-zs');
  assert.equal(normalized[0].caption, 'Video One');
  assert.deepEqual(normalized[7], { url: '', caption: '' });

  assert.equal(resolveMediaPageVideosHeading(undefined), 'Campaign Videos');
  assert.equal(resolveMediaPageVideosHeading('   '), 'Campaign Videos');
  assert.equal(resolveMediaPageVideosHeading('  Official Interviews  '), 'Official Interviews');
});

test('resolveMediaPageBottomBgs alternates slideshow background when MediaPage videos are visible', () => {
  assert.deepEqual(resolveMediaPageBottomBgs(false), {
    videosBg: 'section-white',
    slideshowBg: 'section-white',
  });
  assert.deepEqual(resolveMediaPageBottomBgs(true), {
    videosBg: 'section-white',
    slideshowBg: 'section-ivory',
  });
});

test('AdminPage exposes 4x2 Media Page Video inputs and MediaPage renders them above media-slideshow-section', () => {
  const adminSource = fs.readFileSync(path.join(ROOT_DIR, 'src', 'pages', 'AdminPage.tsx'), 'utf8');
  assert.ok(adminSource.includes('Media Page Videos (4 Rows × 2 Videos)'));
  assert.ok(adminSource.includes('set-media-videos-heading'));
  assert.ok(adminSource.includes('set-media-video-url-${idx}'));
  assert.ok(adminSource.includes('set-media-video-caption-${idx}'));

  const mediaSource = fs.readFileSync(path.join(ROOT_DIR, 'src', 'pages', 'MediaPage.tsx'), 'utf8');
  const enquiriesIdx = mediaSource.indexOf('Send Media Enquiry');
  const videosIdx = mediaSource.indexOf('data-testid="media-videos-section"');
  const slideshowIdx = mediaSource.indexOf('sectionTestId="media-slideshow-section"');

  assert.ok(enquiriesIdx !== -1);
  assert.ok(videosIdx > enquiriesIdx, 'media-videos-section must sit after Media Enquiries');
  assert.ok(slideshowIdx > videosIdx, 'media-slideshow-section must sit after media-videos-section');
});
