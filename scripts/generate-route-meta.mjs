import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const SITE_URL = 'https://gooddeed.day';

/**
 * Per-route SEO metadata for the 8 non-root public routes.
 * Used at build time to emit static dist/<route>/index.html files
 * so crawlers and social unfurlers receive route-specific tags without JS.
 */
export const ROUTE_META = [
  {
    path: '/light-up-australia',
    title: 'Light Up Australia — Good Deed Day Australia',
    description:
      'Submit a good deed and watch communities across Australia light up on the interactive Light Up Australia map for 14 December.',
    canonicalUrl: `${SITE_URL}/light-up-australia`,
  },
  {
    path: '/vision',
    title: 'Our Vision — Good Deed Day Australia',
    description:
      'Discover the vision behind Good Deed Day on 14 December: a proposed national day of remembrance, goodness and unity across Australia.',
    canonicalUrl: `${SITE_URL}/vision`,
  },
  {
    path: '/media',
    title: 'Media & Press — Good Deed Day Australia',
    description:
      'Read media releases, campaign updates, and press coverage for Good Deed Day Australia on 14 December.',
    canonicalUrl: `${SITE_URL}/media`,
  },
  {
    path: '/resources',
    title: 'Resources — Good Deed Day Australia',
    description:
      'Download campaign toolkits, posters, logos, and community resources to help spread Good Deed Day on 14 December.',
    canonicalUrl: `${SITE_URL}/resources`,
  },
  {
    path: '/socials',
    title: 'Socials & Share — Good Deed Day Australia',
    description:
      'Share your Good Deed Day supporter badge, follow the campaign on social media, and inspire others to do good on 14 December.',
    canonicalUrl: `${SITE_URL}/socials`,
  },
  {
    path: '/contact',
    title: 'Contact Us — Good Deed Day Australia',
    description:
      'Get in touch with the Good Deed Day Australia team for general, media, resource, or partnership enquiries.',
    canonicalUrl: `${SITE_URL}/contact`,
  },
  {
    path: '/privacy',
    title: 'Privacy Policy — Good Deed Day Australia',
    description:
      'Read the Good Deed Day Australia privacy policy explaining how we collect, use, and protect your information.',
    canonicalUrl: `${SITE_URL}/privacy`,
  },
  {
    path: '/terms',
    title: 'Terms of Use — Good Deed Day Australia',
    description:
      'Review the terms of use for the Good Deed Day Australia website and community deed submissions.',
    canonicalUrl: `${SITE_URL}/terms`,
  },
];

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll('"', '&quot;');
}

function injectBeforeHeadClose(html, tag) {
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, `  ${tag}\n  </head>`);
  }
  return `${html}\n${tag}`;
}

function upsertMetaTag(html, attrName, attrValue, content) {
  const escapedContent = escapeAttr(content);
  const tag = `<meta ${attrName}="${attrValue}" content="${escapedContent}" />`;
  const regex = new RegExp(
    `<meta\\b[^>]*\\b${attrName}=["']${attrValue}["'][^>]*>`,
    'i'
  );
  if (regex.test(html)) {
    return html.replace(regex, tag);
  }
  return injectBeforeHeadClose(html, tag);
}

function upsertCanonicalLink(html, canonicalUrl) {
  const escapedUrl = escapeAttr(canonicalUrl);
  const tag = `<link rel="canonical" href="${escapedUrl}" />`;
  const regex = /<link\b[^>]*\brel=["']canonical["'][^>]*>/i;
  if (regex.test(html)) {
    return html.replace(regex, tag);
  }
  return injectBeforeHeadClose(html, tag);
}

function upsertTitle(html, title) {
  const tag = `<title>${escapeHtml(title)}</title>`;
  if (/<title>[\s\S]*?<\/title>/i.test(html)) {
    return html.replace(/<title>[\s\S]*?<\/title>/i, tag);
  }
  return injectBeforeHeadClose(html, tag);
}

/**
 * Render route-specific HTML by updating title, description, canonical link,
 * Open Graph, and Twitter Card meta tags on top of a base index.html string.
 */
export function renderRouteHtml(baseHtml, routeMeta) {
  let html = baseHtml;
  html = upsertTitle(html, routeMeta.title);
  html = upsertMetaTag(html, 'name', 'description', routeMeta.description);
  html = upsertCanonicalLink(html, routeMeta.canonicalUrl);
  html = upsertMetaTag(html, 'property', 'og:url', routeMeta.canonicalUrl);
  html = upsertMetaTag(html, 'property', 'og:title', routeMeta.title);
  html = upsertMetaTag(html, 'property', 'og:description', routeMeta.description);
  html = upsertMetaTag(html, 'name', 'twitter:title', routeMeta.title);
  html = upsertMetaTag(html, 'name', 'twitter:description', routeMeta.description);
  return html;
}

export function writeVersionManifest(
  distDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist'),
  version,
  publishedAt
) {
  let resolvedVersion = typeof version === 'string' ? version.trim() : '';
  if (!resolvedVersion) {
    const pkgPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    resolvedVersion = String(pkg.version || '').trim();
  }
  const payload = {
    version: resolvedVersion,
    publishedAt: typeof publishedAt === 'string' && publishedAt.trim() ? publishedAt.trim() : new Date().toISOString(),
  };
  fs.mkdirSync(distDir, { recursive: true });
  const outFile = path.join(distDir, 'version.json');
  fs.writeFileSync(outFile, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  return payload;
}

export function generateRouteMetaFiles(distDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')) {
  const baseIndexPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(baseIndexPath)) {
    throw new Error(`Base HTML file not found at ${baseIndexPath}. Run vite build first.`);
  }
  const baseHtml = fs.readFileSync(baseIndexPath, 'utf8');

  for (const routeMeta of ROUTE_META) {
    const relativeRoute = routeMeta.path.replace(/^\/+/, '');
    const outDir = path.join(distDir, relativeRoute);
    fs.mkdirSync(outDir, { recursive: true });
    const outFile = path.join(outDir, 'index.html');
    fs.writeFileSync(outFile, renderRouteHtml(baseHtml, routeMeta), 'utf8');
  }
  writeVersionManifest(distDir);
  return ROUTE_META.length;
}

const isCli =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isCli) {
  const count = generateRouteMetaFiles();
  console.log(`Generated route metadata HTML for ${count} routes.`);
}
