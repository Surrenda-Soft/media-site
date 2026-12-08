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

test('showHomeMediaLaunch and showMediaPageLaunch default to true and toggle independently in store', () => {
  ensureMockStorage();
  resetStoreState();

  assert.equal(DEFAULT_SETTINGS.showHomeMediaLaunch, true);
  assert.equal(DEFAULT_SETTINGS.showMediaPageLaunch, true);

  let state = loadStoreState();
  saveStoreState({
    ...state,
    settings: { ...state.settings, showHomeMediaLaunch: false },
  });
  state = loadStoreState();
  assert.equal(state.settings.showHomeMediaLaunch, false);
  assert.equal(state.settings.showMediaPageLaunch, true);

  saveStoreState({
    ...state,
    settings: { ...state.settings, showMediaPageLaunch: false },
  });
  const reloaded = loadStoreState();
  assert.equal(reloaded.settings.showHomeMediaLaunch, false);
  assert.equal(reloaded.settings.showMediaPageLaunch, false);
});

test('AdminPage renders both publish checkboxes and HomePage / MediaPage gate launch sections', () => {
  const adminSrc = fs.readFileSync(path.resolve('src/pages/AdminPage.tsx'), 'utf8');
  const homeSrc = fs.readFileSync(path.resolve('src/pages/HomePage.tsx'), 'utf8');
  const mediaSrc = fs.readFileSync(path.resolve('src/pages/MediaPage.tsx'), 'utf8');

  assert.match(adminSrc, /showHomeMediaLaunch/);
  assert.match(adminSrc, /Publish National Media Launch section on Home page/);
  assert.match(adminSrc, /showMediaPageLaunch/);
  assert.match(adminSrc, /Publish National Media Launch section on Media Centre page/);

  assert.match(homeSrc, /store\.settings\.showHomeMediaLaunch !== false/);
  assert.match(mediaSrc, /store\.settings\.showMediaPageLaunch !== false/);
});
