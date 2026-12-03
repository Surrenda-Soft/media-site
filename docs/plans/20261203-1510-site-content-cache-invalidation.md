# Plan: Site Content Cache Invalidation & Playwright UAT Suite

- **Status:** Complete
- **Date:** 2026-12-03
- **Feature:** `F-004` (`tests/acceptance/F-004-firebase-snapshots-and-rollup.md`)

## User Story

As a campaign administrator publishing CMS updates, I want the public `site-content` cache to refresh within 60 seconds and clear immediately on publish—backed by an end-to-end Playwright UAT suite—so that published Media, Resources, and Settings changes appear reliably without stale browser caches.

## Acceptance Criteria

- **4.1:** Given `src/services/firebaseSnapshotAdapter.ts`, when public site content is cached or published, then `SITE_CONTENT_CACHE_TTL_MS` is `60 * 1000` (60 seconds) and `publishSiteContentSnapshot` automatically calls `clearCachedSnapshot('gdd-snapshot-site-content')`.
- **5.3 (Playwright UAT Suite):** Given `playwright.config.ts` and `tests/uat/f-005-admin-media-resources.spec.ts`, when `npm run test:uat` runs, then Playwright executes browser-level UAT verification against the built/served application.

## Contract

- **Snapshot Cache:** `SITE_CONTENT_CACHE_TTL_MS` (`60 * 1000`) and `clearCachedSnapshot('gdd-snapshot-site-content')` in `src/services/firebaseSnapshotAdapter.ts`
- **UAT Harness:** `playwright.config.ts`, `package.json` (`"test:uat"` script), `tests/uat/f-005-admin-media-resources.spec.ts`, `.gitignore` (Playwright report/cache exclusions)

## Verification Commands

- `npm test` — passed
- `npm run test:uat` — passed
- `npm run lint` — passed
- `npm run build` — passed
