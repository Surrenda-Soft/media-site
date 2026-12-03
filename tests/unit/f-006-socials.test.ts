import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildSocialShareLinks,
  DEFAULT_SOCIAL_CAPTION,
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
});
