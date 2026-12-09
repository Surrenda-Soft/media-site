import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ROUTE_META, renderRouteHtml } from '../../scripts/generate-route-meta.mjs';

const ROOT = process.cwd();

const EXPECTED_PUBLIC_ROUTES = [
  '/',
  '/light-up-australia',
  '/vision',
  '/media',
  '/resources',
  '/socials',
  '/contact',
  '/privacy',
  '/terms',
];

test('public/sitemap.xml lists all 9 public routes and excludes admin and supporter intake', () => {
  const sitemapPath = path.join(ROOT, 'public', 'sitemap.xml');
  assert.equal(fs.existsSync(sitemapPath), true);
  const xml = fs.readFileSync(sitemapPath, 'utf8');

  const locs = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1]);
  assert.equal(locs.length, 9);

  for (const route of EXPECTED_PUBLIC_ROUTES) {
    const expectedUrl = route === '/' ? 'https://gooddeed.day/' : `https://gooddeed.day${route}`;
    assert.ok(locs.includes(expectedUrl), `Missing sitemap URL: ${expectedUrl}`);
  }

  assert.equal(xml.includes('/admin'), false);
  assert.equal(xml.includes('/supportus-today-gdday'), false);
});

test('public/robots.txt keeps disallows and declares Sitemap', () => {
  const robotsPath = path.join(ROOT, 'public', 'robots.txt');
  const content = fs.readFileSync(robotsPath, 'utf8');

  assert.match(content, /^User-agent:\s*\*/m);
  assert.match(content, /^Disallow:\s*\/supportus-today-gdday/m);
  assert.match(content, /^Disallow:\s*\/admin/m);
  assert.match(content, /^Sitemap:\s*https:\/\/gooddeed\.day\/sitemap\.xml/m);
});

test('firebase.json sets X-Robots-Tag noindex for /admin{,/**} and Cache-Control for /documents/**', () => {
  const firebaseConfig = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'firebase.json'), 'utf8')
  );
  const headers = firebaseConfig.hosting.headers;

  const adminRule = headers.find((rule) => rule.source === '/admin{,/**}');
  assert.ok(adminRule, 'Missing /admin{,/**} header rule');
  assert.deepEqual(adminRule.headers, [
    { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
  ]);

  const docsRule = headers.find((rule) => rule.source === '/documents/**');
  assert.ok(docsRule, 'Missing /documents/** header rule');
  assert.deepEqual(docsRule.headers, [
    { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
  ]);
});

test('ROUTE_META covers the 8 non-root public routes with canonicalUrl', () => {
  assert.equal(ROUTE_META.length, 8);
  const paths = ROUTE_META.map((entry) => entry.path);
  for (const route of EXPECTED_PUBLIC_ROUTES.filter((r) => r !== '/')) {
    assert.ok(paths.includes(route), `Missing ROUTE_META entry for ${route}`);
  }
  for (const entry of ROUTE_META) {
    assert.equal(entry.canonicalUrl, `https://gooddeed.day${entry.path}`);
    assert.ok(entry.title.length > 0);
    assert.ok(entry.description.length > 0);
  }
});

test('renderRouteHtml replaces and injects route metadata with escaped attribute values', () => {
  const baseHtml = `<!doctype html>
<html lang="en-AU">
  <head>
    <title>Base Title</title>
    <meta name="description" content="Base description" />
    <meta property="og:title" content="Base OG Title" />
    <meta property="og:description" content="Base OG Description" />
  </head>
  <body></body>
</html>`;

  const rendered = renderRouteHtml(baseHtml, {
    path: '/vision',
    title: 'Our Vision — "Good" & Unity',
    description: 'Learn about "14 December" & unity.',
    canonicalUrl: 'https://gooddeed.day/vision',
  });

  assert.ok(rendered.includes('<title>Our Vision — "Good" &amp; Unity</title>'));
  assert.ok(
    rendered.includes('<meta name="description" content="Learn about &quot;14 December&quot; &amp; unity." />')
  );
  assert.ok(rendered.includes('<link rel="canonical" href="https://gooddeed.day/vision" />'));
  assert.ok(rendered.includes('<meta property="og:url" content="https://gooddeed.day/vision" />'));
  assert.ok(
    rendered.includes('<meta property="og:title" content="Our Vision — &quot;Good&quot; &amp; Unity" />')
  );
  assert.ok(
    rendered.includes('<meta property="og:description" content="Learn about &quot;14 December&quot; &amp; unity." />')
  );
  assert.ok(
    rendered.includes('<meta name="twitter:title" content="Our Vision — &quot;Good&quot; &amp; Unity" />')
  );
  assert.ok(
    rendered.includes('<meta name="twitter:description" content="Learn about &quot;14 December&quot; &amp; unity." />')
  );
});
