import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  DEFAULT_SETTINGS,
  loadStoreState,
  resetStoreState,
  saveStoreState,
} from '../../src/services/campaignRepository.ts';

function ensureMockStorage() {
  const data = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        data.set(key, value);
      },
      removeItem: (key: string) => {
        data.delete(key);
      },
      clear: () => {
        data.clear();
      },
    },
    configurable: true,
  });
}

test('storyVideoUrl2 defaults to empty string and persists in campaign settings store', () => {
  ensureMockStorage();
  resetStoreState();

  assert.equal(DEFAULT_SETTINGS.storyVideoUrl2, '');
  assert.equal(DEFAULT_SETTINGS.storyVideoCaption, '');
  assert.equal(DEFAULT_SETTINGS.storyVideoCaption2, '');
  assert.equal(DEFAULT_SETTINGS.storyVideoUrl3, '');
  assert.equal(DEFAULT_SETTINGS.storyVideoCaption3, '');

  const state = loadStoreState();
  saveStoreState({
    ...state,
    settings: {
      ...state.settings,
      showStoryVideo: true,
      storyVideoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      storyVideoCaption: 'Line 1\nLine 2',
      storyVideoUrl2: 'https://www.youtube.com/shorts/5T2wWJ6v12k',
      storyVideoCaption2: 'Second caption\nNext line',
      storyVideoUrl3: 'https://www.youtube.com/shorts/XOM_xOFbiQM',
      storyVideoCaption3: 'Third caption\nLine 2',
    },
  });

  const reloaded = loadStoreState();
  assert.equal(reloaded.settings.storyVideoUrl2, 'https://www.youtube.com/shorts/5T2wWJ6v12k');
  assert.equal(reloaded.settings.storyVideoCaption, 'Line 1\nLine 2');
  assert.equal(reloaded.settings.storyVideoCaption2, 'Second caption\nNext line');
  assert.equal(reloaded.settings.storyVideoUrl3, 'https://www.youtube.com/shorts/XOM_xOFbiQM');
  assert.equal(reloaded.settings.storyVideoCaption3, 'Third caption\nLine 2');
});

test('AdminPage includes second video input and HomePage renders responsive videoGrid for two videos', () => {
  const adminSrc = fs.readFileSync(path.resolve('src/pages/AdminPage.tsx'), 'utf8');
  const homeSrc = fs.readFileSync(path.resolve('src/pages/HomePage.tsx'), 'utf8');

  assert.match(adminSrc, /set-video-url-2/);
  assert.match(adminSrc, /Second YouTube or Vimeo URL \(optional\)/);
  assert.match(adminSrc, /storyVideoUrl2/);
  assert.match(adminSrc, /set-video-caption/);
  assert.match(adminSrc, /set-video-caption-2/);
  assert.match(adminSrc, /storyVideoCaption/);
  assert.match(adminSrc, /storyVideoCaption2/);
  assert.match(adminSrc, /set-video-url-3/);
  assert.match(adminSrc, /Third YouTube or Vimeo URL \(optional\)/);
  assert.match(adminSrc, /storyVideoUrl3/);
  assert.match(adminSrc, /set-video-caption-3/);
  assert.match(adminSrc, /storyVideoCaption3/);

  assert.match(homeSrc, /storyEmbedUrl2/);
  assert.match(homeSrc, /storyEmbedUrl3/);
  assert.match(homeSrc, /storyVideos\.map/);
  assert.match(homeSrc, /isTopLandscapeWithPortraitPair/);
  assert.match(homeSrc, /story-video-top-row/);
  assert.match(homeSrc, /story-video-portrait-pair/);
  assert.match(homeSrc, /styles\.videoPortraitPairRow/);
  assert.match(homeSrc, /hasTwoStoryVideos/);
  assert.match(homeSrc, /styles\.videoGrid/);
  assert.match(homeSrc, /styles\.videoCaption/);
  assert.match(homeSrc, /whiteSpace:\s*'pre-line'/);
  assert.match(homeSrc, /repeat\(auto-fit, minmax\(min\(100%, 320px\), 1fr\)\)/);
  assert.match(homeSrc, /videoFramePortraitGrid:\s*\{[\s\S]*maxWidth:\s*285/);
  assert.match(homeSrc, /videoGridColLandscape:\s*\{[\s\S]*maxWidth:\s*685/);
  assert.match(homeSrc, /videoGrid:\s*\{[\s\S]*alignItems:\s*'center'/);
});
