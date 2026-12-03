import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

test('official PNG logos exist in public/assets/logos and no SVG logos remain', () => {
  const expectedPngs = [
    'GoodDeedLogo-Transparent-Horizontal.png',
    'GoodDeedLogo-Transparent-Vertical.png',
    'GoodDeedLogo-Transparent-White.png',
    'GoodDeedLogo-Vertical-White-Background.png',
  ];
  for (const name of expectedPngs) {
    assert.ok(fs.existsSync(path.resolve('public/assets/logos', name)), `Expected ${name} in public/assets/logos`);
  }
  const publicSvgs = fs
    .readdirSync(path.resolve('public/assets/logos'))
    .filter((f) => f.toLowerCase().endsWith('.svg'));
  assert.deepEqual(publicSvgs, []);

  if (fs.existsSync(path.resolve('docs/resources'))) {
    const docSvgs = fs
      .readdirSync(path.resolve('docs/resources'))
      .filter((f) => f.toLowerCase().endsWith('.svg'));
    assert.deepEqual(docSvgs, []);
  }
});

test('onemitzvah-live-preview.png and bondi-hero-with-logo-dropshadow.jpg exist in public/images', () => {
  assert.ok(fs.existsSync(path.resolve('public/images/onemitzvah-live-preview.png')));
  assert.ok(fs.existsSync(path.resolve('public/images/bondi-hero-with-logo-dropshadow.jpg')));
});
