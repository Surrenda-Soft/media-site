---
status: completed
features: [F-014]
---

# F-014 — Google SEO Sitemap, Crawl Rules, and Static Route Metadata

- **Status:** Complete
- **Date:** 2026-12-08
- **Feature:** `F-014`

## User Story

> **As a** Good Deed Day campaign organiser,
> **I want** search engines and social crawlers to discover all 9 public routes via `sitemap.xml`, respect `noindex`/`Disallow` boundaries for `/admin` and `/supportus-today-gdday`, and receive route-specific `<title>`, `<meta>`, canonical, Open Graph, and Twitter Card tags in pre-rendered `dist/<route>/index.html` files,
> **So that** Good Deed Day pages rank accurately in Google Search and unfurl cleanly when shared.

## Acceptance Criteria

- **14.1:** `public/sitemap.xml` lists all 9 public routes on `https://gooddeed.day` (`/`, `/light-up-australia`, `/vision`, `/media`, `/resources`, `/socials`, `/contact`, `/privacy`, `/terms`) and excludes `/admin` and `/supportus-today-gdday`.
- **14.2:** `public/robots.txt` keeps `User-agent: *`, `Disallow: /supportus-today-gdday`, `Disallow: /admin`, and appends `Sitemap: https://gooddeed.day/sitemap.xml`.
- **14.3:** `firebase.json` `hosting.headers` includes `X-Robots-Tag: noindex, nofollow, noarchive` for `/admin{,/**}` and `Cache-Control: public, max-age=604800` for `/documents/**`.
- **14.4:** `scripts/generate-route-meta.mjs` exports `ROUTE_META` (all 8 non-root public routes) and `renderRouteHtml(baseHtml, routeMeta)` with escaped attribute values, and when invoked as CLI writes `dist/<route>/index.html` from `dist/index.html`.
- **14.5:** `package.json` `"build"` script runs `tsc -b && vite build && node scripts/generate-route-meta.mjs` without altering `"version"`.

## Contract

- `SITE_URL`: `https://gooddeed.day`
- Public routes: `/`, `/light-up-australia`, `/vision`, `/media`, `/resources`, `/socials`, `/contact`, `/privacy`, `/terms`
- Excluded / `noindex` routes: `/admin`, `/supportus-today-gdday`
- `ROUTE_META` entry shape: `{ path, title, description, canonicalUrl }`
- `renderRouteHtml(baseHtml, routeMeta)`: updates/injects `<title>`, `meta[name="description"]`, `link[rel="canonical"]`, `meta[property="og:url"]`, `meta[property="og:title"]`, `meta[property="og:description"]`, `meta[name="twitter:title"]`, and `meta[name="twitter:description"]`.

## Verification Commands

```powershell
npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run test:integ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run lint; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npx tsc -b; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```
