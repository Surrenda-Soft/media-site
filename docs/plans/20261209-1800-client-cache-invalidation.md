---
name: client-cache-invalidation
overview: Flush client snapshot caches on minor or major SemVer changes and enforce Firebase Hosting revalidation headers on HTML, logos, images, and documents.
status: completed
approvedAt: "2026-12-09T18:02:00+11:00"
branch: feat/client-cache-invalidation
shipped: "2026-12-09"
version: 0.4.4
features:
  - F-017
bugs: []
todos:
  - id: hosting-headers
    content: Update firebase.json Cache-Control headers for **/*.html, /assets/logos/**, /images/**, and /documents/**
    status: completed
  - id: cache-bust-service
    content: Add getMajorMinorVersion and invalidateClientCachesOnMinorOrMajorChange in src/services/cacheBust.ts and wire in src/main.tsx
    status: completed
  - id: verify-f017
    content: Add tests/unit/f-017-cache-invalidation.test.ts and update f-014-seo-sitemap-and-build.test.ts
    status: completed
isProject: false
---

# F-017 — Client Browser Cache Invalidation (Minor/Major)

- **Status:** Complete
- **Date:** 2026-12-09
- **Feature:** `F-017`

## User story

As a site operator, I want client snapshot caches and Cache Storage flushed automatically on minor or major version bumps and unhashed static assets revalidated via HTTP headers, so that returning visitors see updated content and media without manual hard refreshes.

## Acceptance criteria

1. Given `invalidateClientCachesOnMinorOrMajorChange(__APP_VERSION__)` in `src/main.tsx`, when only the patch version changes (e.g., `0.4.3` → `0.4.4`), then `gdd-snapshot-site-content` and `gdd-snapshot-map-*` remain cached.
2. Given a minor or major version change (e.g., `0.4.4` → `0.5.0` or `1.0.0`), when the app boots, then public snapshot caches and Cache Storage are cleared while unrelated keys such as admin auth sessions are preserved.
3. Given `firebase.json`, when responses are served, then `**/*.html` sends `no-cache, no-store, must-revalidate` and `/assets/logos/**`, `/images/**`, and `/documents/**` send `public, max-age=0, must-revalidate`.

## Verification commands

```powershell
npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run test:integ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run lint; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npx tsc -b; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```
