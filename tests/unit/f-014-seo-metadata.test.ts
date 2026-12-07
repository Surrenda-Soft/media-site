import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { applyRouteSeo, getRouteSeo, ROUTE_SEO, SITE_URL } from '../../src/services/seo.ts';

const PUBLIC_ROUTES = [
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

const NOINDEX_ROUTES = ['/admin', '/supportus-today-gdday'];

test('getRouteSeo returns unique titles, descriptions, and canonical URLs for all 9 public routes', () => {
  const titles = new Set<string>();
  const descriptions = new Set<string>();

  for (const route of PUBLIC_ROUTES) {
    const meta = getRouteSeo(route);
    assert.equal(meta.path, route);
    assert.equal(meta.canonicalUrl, `${SITE_URL}${route === '/' ? '/' : route}`);
    assert.equal(meta.robots, undefined);
    assert.ok(meta.title.length > 0, `Missing title for ${route}`);
    assert.ok(meta.description.length > 0, `Missing description for ${route}`);
    titles.add(meta.title);
    descriptions.add(meta.description);
  }

  assert.equal(titles.size, PUBLIC_ROUTES.length);
  assert.equal(descriptions.size, PUBLIC_ROUTES.length);
  assert.equal(Object.keys(ROUTE_SEO).length, PUBLIC_ROUTES.length + NOINDEX_ROUTES.length);
});

test('getRouteSeo marks /admin and /supportus-today-gdday as noindex, nofollow', () => {
  for (const route of NOINDEX_ROUTES) {
    const meta = getRouteSeo(route);
    assert.equal(meta.path, route);
    assert.equal(meta.robots, 'noindex, nofollow');
    assert.equal(meta.canonicalUrl, `${SITE_URL}${route}`);
  }
});

test('getRouteSeo falls back to / for unknown routes and normalizes trailing slashes', () => {
  assert.deepEqual(getRouteSeo('/non-existent-route'), getRouteSeo('/'));
  assert.deepEqual(getRouteSeo('/vision/'), getRouteSeo('/vision'));
});

test('applyRouteSeo is safe when document is undefined and updates all SEO tags when document exists', () => {
  const g = globalThis as Record<string, unknown>;
  const prevDocument = g.document;

  g.document = undefined;
  assert.doesNotThrow(() => applyRouteSeo('/vision'));

  interface MockElement {
    tagName: string;
    attrs: Record<string, string>;
    setAttribute: (name: string, value: string) => void;
    getAttribute: (name: string) => string | undefined;
  }

  const elements: MockElement[] = [];
  const createEl = (tagName: string): MockElement => {
    const attrs: Record<string, string> = {};
    return {
      tagName,
      attrs,
      setAttribute: (name: string, value: string) => {
        attrs[name] = value;
      },
      getAttribute: (name: string) => attrs[name],
    };
  };

  const findBySelector = (selector: string): MockElement | null => {
    const metaMatch = /^meta\[(name|property)="([^"]+)"\]$/.exec(selector);
    if (metaMatch) {
      const [, attr, value] = metaMatch;
      return elements.find((el) => el.tagName === 'meta' && el.attrs[attr] === value) ?? null;
    }
    if (selector === 'link[rel="canonical"]') {
      return elements.find((el) => el.tagName === 'link' && el.attrs.rel === 'canonical') ?? null;
    }
    return null;
  };

  const mockDoc = {
    title: '',
    querySelector: findBySelector,
    createElement: createEl,
    head: {
      appendChild: (el: MockElement) => {
        elements.push(el);
      },
    },
  };

  g.document = mockDoc;

  try {
    applyRouteSeo('/vision');
    const vision = getRouteSeo('/vision');
    assert.equal(mockDoc.title, vision.title);
    assert.equal(findBySelector('meta[name="description"]')?.attrs.content, vision.description);
    assert.equal(findBySelector('meta[name="robots"]')?.attrs.content, 'index, follow');
    assert.equal(findBySelector('link[rel="canonical"]')?.attrs.href, vision.canonicalUrl);
    assert.equal(findBySelector('meta[property="og:url"]')?.attrs.content, vision.canonicalUrl);
    assert.equal(findBySelector('meta[property="og:title"]')?.attrs.content, vision.title);
    assert.equal(findBySelector('meta[property="og:description"]')?.attrs.content, vision.description);
    assert.equal(findBySelector('meta[name="twitter:title"]')?.attrs.content, vision.title);
    assert.equal(findBySelector('meta[name="twitter:description"]')?.attrs.content, vision.description);

    applyRouteSeo('/admin');
    const admin = getRouteSeo('/admin');
    assert.equal(mockDoc.title, admin.title);
    assert.equal(findBySelector('meta[name="robots"]')?.attrs.content, 'noindex, nofollow');
    assert.equal(findBySelector('link[rel="canonical"]')?.attrs.href, admin.canonicalUrl);
  } finally {
    g.document = prevDocument;
  }
});

test('index.html contains canonical, preload, OG, Twitter, and JSON-LD structured data tags', () => {
  const html = readFileSync(path.resolve('index.html'), 'utf8');

  assert.match(html, /<link rel="canonical" href="https:\/\/gooddeed\.day\/" \/>/);
  assert.match(html, /<link rel="apple-touch-icon" href="\/assets\/logos\/GoodDeedDay-Icon\.png" \/>/);
  assert.match(
    html,
    /<link rel="preload" as="image" href="\/images\/bondi-hero-with-logo-dropshadow\.jpg" \/>/,
  );
  assert.match(
    html,
    /<meta property="og:image" content="https:\/\/gooddeed\.day\/images\/bondi-hero-with-logo-dropshadow\.jpg" \/>/,
  );
  assert.match(html, /<meta property="og:url" content="https:\/\/gooddeed\.day\/" \/>/);
  assert.match(html, /<meta property="og:site_name" content="Good Deed Day Australia" \/>/);
  assert.match(html, /<meta property="og:locale" content="en_AU" \/>/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image" \/>/);
  assert.match(
    html,
    /<meta name="twitter:title" content="Good Deed Day Australia — 14 December \| Be the Light\. Do Good\." \/>/,
  );
  assert.match(html, /<meta\s+name="twitter:description"/);
  assert.match(
    html,
    /<meta name="twitter:image" content="https:\/\/gooddeed\.day\/images\/bondi-hero-with-logo-dropshadow\.jpg" \/>/,
  );

  const jsonLdMatch = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html);
  assert.ok(jsonLdMatch, 'index.html should contain JSON-LD script');
  const parsed = JSON.parse(jsonLdMatch[1]) as {
    '@context': string;
    '@graph': Array<Record<string, unknown>>;
  };
  assert.equal(parsed['@context'], 'https://schema.org');
  const types = parsed['@graph'].map((entry) => entry['@type']);
  assert.deepEqual(types, ['Organization', 'WebSite', 'Event']);
  assert.equal(parsed['@graph'][0].logo, 'https://gooddeed.day/assets/logos/GoodDeedDay-Icon.png');
  assert.equal(parsed['@graph'][2].startDate, '2026-12-14');
  assert.equal(parsed['@graph'][2].endDate, '2026-12-14');
  assert.equal(parsed['@graph'][2].isAccessibleForFree, true);
});

test('src/App.tsx invokes applyRouteSeo(route) in AppShell', () => {
  const appSource = readFileSync(path.resolve('src/App.tsx'), 'utf8');
  assert.match(appSource, /import\s+\{\s*applyRouteSeo\s*\}\s+from\s+'\.\/services\/seo';/);
  assert.match(appSource, /useEffect\(\(\)\s*=>\s*\{\s*applyRouteSeo\(route\);\s*\},\s*\[route\]\);/);
});
