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

test('Footer renders right-justified software version from package.json under Powered by SurrendaSoft', () => {
  const viteConfig = fs.readFileSync(path.resolve('vite.config.ts'), 'utf8');
  const footer = fs.readFileSync(path.resolve('src/components/Footer.tsx'), 'utf8');
  assert.match(viteConfig, /__APP_VERSION__:\s*JSON\.stringify\(pkg\.version\)/);
  assert.match(viteConfig, /__LAST_PUBLISHED_AT__:\s*JSON\.stringify\(/);
  assert.match(footer, /alignItems:\s*'flex-end'/);
  assert.match(
    footer,
    /Powered by[\s\S]*Version:\s*\{__APP_VERSION__\}[\s\S]*Last Published:[\s\S]*formatPublishedDate\(__LAST_PUBLISHED_AT__\)/
  );
});
