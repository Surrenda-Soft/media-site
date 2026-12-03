import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildSocialShareLinks,
  DEFAULT_SOCIAL_CAPTION,
  getSocialSharePageUrl,
  SOCIAL_DESIGNS,
  SOCIAL_FORMATS,
} from '../../src/services/socialsShare.ts';

test('SOCIAL_DESIGNS defines 3 designs with existing public logo assets', () => {
  const designs = Object.values(SOCIAL_DESIGNS);
  assert.equal(designs.length, 3);
  assert.deepEqual(
    designs.map((d) => d.id),
    ['teal', 'cream', 'bondi']
  );

  for (const design of designs) {
    const filePath = path.resolve(process.cwd(), 'public', design.logo.replace(/^\//, ''));
    assert.equal(fs.existsSync(filePath), true, `Missing logo file: ${filePath}`);
  }
});

test('SOCIAL_FORMATS defines square, story, and wide formats with exact export dimensions', () => {
  assert.equal(SOCIAL_FORMATS.square.exportW, 1080);
  assert.equal(SOCIAL_FORMATS.square.exportH, 1080);
  assert.equal(SOCIAL_FORMATS.story.exportW, 1080);
  assert.equal(SOCIAL_FORMATS.story.exportH, 1920);
  assert.equal(SOCIAL_FORMATS.wide.exportW, 1200);
  assert.equal(SOCIAL_FORMATS.wide.exportH, 630);
});

test('buildSocialShareLinks returns 6 encoded platform share links', () => {
  const links = buildSocialShareLinks(DEFAULT_SOCIAL_CAPTION, 'https://gooddeed.day');
  assert.deepEqual(
    links.map((l) => l.name),
    ['Facebook', 'X', 'LinkedIn', 'WhatsApp', 'Threads', 'Email']
  );

  for (const link of links) {
    assert.ok(
      link.href.startsWith('https://') || link.href.startsWith('mailto:'),
      `Unexpected share href: ${link.href}`
    );
  }
  assert.ok(links[1].href.includes(encodeURIComponent('#GoodDeedDay')));

  const shareUrl = getSocialSharePageUrl('bondi', 'https://good-deed-day-au.web.app');
  assert.equal(shareUrl, 'https://good-deed-day-au.web.app/share/bondi.html');
  const targetedLinks = buildSocialShareLinks(DEFAULT_SOCIAL_CAPTION, shareUrl);
  assert.ok(targetedLinks[0].href.includes(encodeURIComponent(shareUrl))); // Facebook
  assert.ok(targetedLinks[2].href.includes(encodeURIComponent(shareUrl))); // LinkedIn
});

test('Static 1200x630 OG badge PNGs and /share/<design>.html pages exist for all 3 designs', () => {
  for (const id of ['teal', 'cream', 'bondi'] as const) {
    const pngPath = path.resolve(process.cwd(), 'public/images/social', `share-${id}.png`);
    const htmlPath = path.resolve(process.cwd(), 'public/share', `${id}.html`);

    assert.equal(fs.existsSync(pngPath), true, `Missing OG PNG: ${pngPath}`);
    assert.ok(fs.statSync(pngPath).size > 1000, `OG PNG appears empty: ${pngPath}`);

    assert.equal(fs.existsSync(htmlPath), true, `Missing share HTML: ${htmlPath}`);
    const html = fs.readFileSync(htmlPath, 'utf8');
    assert.ok(html.includes(`share-${id}.png`), `Share HTML missing matching og:image: ${htmlPath}`);
    assert.ok(html.includes('property="og:image"'));
  }
});
