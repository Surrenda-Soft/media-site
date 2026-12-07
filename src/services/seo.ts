export const SITE_URL = 'https://gooddeed.day';

export interface RouteSeoMeta {
  path: string;
  title: string;
  description: string;
  canonicalUrl: string;
  robots?: string;
}

function createRouteMeta(
  path: string,
  title: string,
  description: string,
  robots?: string,
): RouteSeoMeta {
  return {
    path,
    title,
    description,
    canonicalUrl: `${SITE_URL}${path === '/' ? '/' : path}`,
    ...(robots ? { robots } : {}),
  };
}

export const ROUTE_SEO: Record<string, RouteSeoMeta> = {
  '/': createRouteMeta(
    '/',
    'Good Deed Day Australia — 14 December | Be the Light. Do Good.',
    'Join Good Deed Day on 14 December, a proposed national day of remembrance, goodness and unity. Do a good deed and help light up Australia.',
  ),
  '/light-up-australia': createRouteMeta(
    '/light-up-australia',
    'Light Up Australia | Good Deed Day — 14 December',
    'Log your good deed and watch Australia illuminate. Every good deed makes a difference.',
  ),
  '/vision': createRouteMeta(
    '/vision',
    'National Vision and Statement | Good Deed Day Australia',
    'Read the complete National Vision and Statement for Good Deed Day — 14 December: Remember, Overcome, Unite, Act, Transform, Inspire.',
  ),
  '/media': createRouteMeta(
    '/media',
    'Media Centre | Good Deed Day Australia — 14 December',
    'News, announcements, official media releases, launch details and resources for the national Good Deed Day campaign.',
  ),
  '/resources': createRouteMeta(
    '/resources',
    'Promotion & Resources | Good Deed Day Australia — 14 December',
    'Download and share Good Deed Day logos, social graphics, printable posters and community guides. Free without registration.',
  ),
  '/socials': createRouteMeta(
    '/socials',
    'Share Your Good Deed | Good Deed Day Australia — 14 December',
    'Download the official Good Deed Day image for your socials, copy the suggested caption, and inspire others to do a good deed.',
  ),
  '/contact': createRouteMeta(
    '/contact',
    'Connect With Us | Good Deed Day Australia — 14 December',
    'Submit general, media, campaign resource or partnership enquiries to the Good Deed Day campaign.',
  ),
  '/privacy': createRouteMeta(
    '/privacy',
    'Privacy Policy | Good Deed Day Australia',
    'How Good Deed Day handles participation submissions, contact enquiries and privacy.',
  ),
  '/terms': createRouteMeta(
    '/terms',
    'Website Terms of Use | Good Deed Day Australia',
    'Terms of use for the Good Deed Day national campaign website.',
  ),
  '/admin': createRouteMeta(
    '/admin',
    'Campaign Administration (Prototype) | Good Deed Day Australia',
    'Prototype administration console for managing Good Deed Day content and moderation.',
    'noindex, nofollow',
  ),
  '/supportus-today-gdday': createRouteMeta(
    '/supportus-today-gdday',
    'Supporter & Leader Intake | Good Deed Day Australia',
    'Private invitation intake for Supporting Organisations and Community Leaders to submit details and artwork for review.',
    'noindex, nofollow',
  ),
};

export function getRouteSeo(route: string): RouteSeoMeta {
  const normalized = route.replace(/\/+$/, '') || '/';
  if (Object.prototype.hasOwnProperty.call(ROUTE_SEO, normalized)) {
    return ROUTE_SEO[normalized];
  }
  return ROUTE_SEO['/'];
}

function upsertMetaTag(
  selector: string,
  attrName: 'name' | 'property',
  attrValue: string,
  content: string,
): void {
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head?.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  let el = document.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head?.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applyRouteSeo(route: string): void {
  if (typeof document === 'undefined') {
    return;
  }

  const meta = getRouteSeo(route);
  document.title = meta.title;

  upsertMetaTag('meta[name="description"]', 'name', 'description', meta.description);
  upsertMetaTag('meta[name="robots"]', 'name', 'robots', meta.robots ?? 'index, follow');
  upsertCanonicalLink(meta.canonicalUrl);

  upsertMetaTag('meta[property="og:url"]', 'property', 'og:url', meta.canonicalUrl);
  upsertMetaTag('meta[property="og:title"]', 'property', 'og:title', meta.title);
  upsertMetaTag('meta[property="og:description"]', 'property', 'og:description', meta.description);

  upsertMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
  upsertMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);
}
