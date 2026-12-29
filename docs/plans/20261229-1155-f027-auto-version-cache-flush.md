---
name: f027-auto-version-cache-flush
overview: Ensure every extensionless HTML route revalidates immediately via Firebase Hosting ** headers, emit dist/version.json, flush client public caches on any version change, and auto-reload stale tabs once without loops.
status: complete
approvedAt: 2026-12-29
branch: feat/f026-good-deed-thought-bubbles
shipped: none
version: 1.1.0
features:
  - F-027
bugs: []
todos:
  - id: hosting-headers
    content: Add top-level ** no-cache header rule to firebase.json and firebase.staging.json (and align staging /images/**).
    status: done
  - id: version-manifest
    content: Emit dist/version.json via writeVersionManifest in scripts/generate-route-meta.mjs.
    status: done
  - id: cache-bust
    content: Add full-version flush, loop-safe checkForAppUpdateAndReload, and installAutoUpdateOnVisibility in src/services/cacheBust.ts and wire into src/main.tsx.
    status: done
  - id: tests-and-release
    content: Extend tests/unit/f-017-cache-invalidation.test.ts, bump version to 1.1.0, update docs/RELEASES.md, verify all suites, and open PR.
    status: done
isProject: false
---

# f027-auto-version-cache-flush

## User story

As a Good Deed Day visitor, I want the website to automatically pick up the latest version and flush stale snapshot caches on my first load (and when returning to an already-open tab) after any update, so that I never need to do a manual hard refresh.

## Acceptance criteria

1. Given `firebase.json` and `firebase.staging.json`, when hosting serves extensionless routes (`/`, `/light-up-australia/`, `/version.json`), then a top-level `"source": "**"` rule sends `Cache-Control: no-cache, no-store, must-revalidate` while later rules keep `/assets/**` immutable (`max-age=31536000, immutable`) and `/images/**`, `/assets/logos/**`, `/documents/**` at `max-age=0, must-revalidate`.
2. Given `npm run build` completes, when `scripts/generate-route-meta.mjs` runs, then `dist/version.json` exists with valid `{ "version": "<package.json version>", "publishedAt": "<ISO timestamp>" }`.
3. Given a returning client loads a new patch, minor, or major version, when `invalidateClientCachesOnVersionChange` runs at boot in `src/main.tsx`, then cached public snapshots (`gdd-snapshot-site-content`, `gdd-snapshot-map-*`) and `caches` are flushed while preserving `gdd-admin-session`.
4. Given an already-open or stale tab detects a newer version in `/version.json` (`cache: 'no-store'`), when `checkForAppUpdateAndReload` runs, then it flushes public caches and calls `reload()` at most once per target version per session (guarded by `sessionStorage`), and cleanly no-ops on matching version, `404`, or non-JSON responses.
5. Given `package.json`, `package-lock.json`, and `docs/RELEASES.md`, when bumped to `1.1.0`, then all three match `1.1.0` and document `F-026` + `F-027`.
6. Given `node --check`, `npm test`, `npm run test:integ`, `npm run lint`, `npm run build`, and `npm run test:uat` run, then all pass with 0 errors.

## Shared Contract

- `firebase.json` & `firebase.staging.json`: `"source": "**"` sets `Cache-Control: no-cache, no-store, must-revalidate` before asset overrides.
- `dist/version.json`: `{ "version": "1.1.0", "publishedAt": "2026-12-29T..." }`.
- `src/services/cacheBust.ts`:
  - `APP_VERSION_STORAGE_KEY = 'gdd-cache-app-version'`
  - `RELOAD_GUARD_STORAGE_KEY = 'gdd-reloaded-for-version'`
  - `normalizeAppVersion(version: string): string`
  - `invalidateClientCachesOnVersionChange(appVersion: string): boolean`
  - `checkForAppUpdateAndReload(currentVersion, options?): Promise<boolean>`
  - `installAutoUpdateOnVisibility(currentVersion, minIntervalMs?): () => void`
  - Backwards-compatible exports preserved: `CACHE_VERSION_STORAGE_KEY`, `getMajorMinorVersion`, `invalidateClientCachesOnMinorOrMajorChange`.

## Verification Commands

- `node --check scripts/generate-route-meta.mjs`
- `npm test`
- `npm run test:integ`
- `npm run lint`
- `npm run build`
- `npm run test:uat`
