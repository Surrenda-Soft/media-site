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

  const state = loadStoreState();
  saveStoreState({
    ...state,
    settings: {
      ...state.settings,
      showStoryVideo: true,
      storyVideoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      storyVideoUrl2: 'https://www.youtube.com/shorts/5T2wWJ6v12k',
    },
  });

  const reloaded = loadStoreState();
  assert.equal(reloaded.settings.storyVideoUrl2, 'https://www.youtube.com/shorts/5T2wWJ6v12k');
});

test('AdminPage includes second video input and HomePage renders responsive videoGrid for two videos', () => {
  const adminSrc = fs.readFileSync(path.resolve('src/pages/AdminPage.tsx'), 'utf8');
  const homeSrc = fs.readFileSync(path.resolve('src/pages/HomePage.tsx'), 'utf8');

  assert.match(adminSrc, /set-video-url-2/);
  assert.match(adminSrc, /Second YouTube or Vimeo URL \(optional\)/);
  assert.match(adminSrc, /storyVideoUrl2/);

  assert.match(homeSrc, /storyEmbedUrl2/);
  assert.match(homeSrc, /hasTwoStoryVideos/);
  assert.match(homeSrc, /styles\.videoGrid/);
  assert.match(homeSrc, /repeat\(auto-fit, minmax\(min\(100%, 320px\), 1fr\)\)/);
});
