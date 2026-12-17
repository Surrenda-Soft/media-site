# Plan: Harden Admin Auth Against Restricted sessionStorage

- **Status:** Complete
- **Date:** 2026-12-17
- **Feature:** `F-005` (`tests/acceptance/F-005-admin-cms-and-uploads.md`)

## User Story

As a campaign administrator signing in from a privacy-restricted browser or private window, I want `signInAdmin` to succeed in memory even if `sessionStorage.setItem` throws, so that a storage restriction is never misreported as `"Unable to reach Firebase Authentication."`.

## Acceptance Criteria

- **5.8:** Given a valid Firebase Authentication response with `admin: true` (or `editor: true`) custom claims, when `sessionStorage.setItem` throws a `SecurityError` or quota error, then `signInAdmin` still returns `{ ok: true, session }` instead of `"Unable to reach Firebase Authentication."`.

## Verification

- `npm test`
- `npm run test:integ`
- `npm run lint`
