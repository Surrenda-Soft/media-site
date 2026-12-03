---
name: audit-remediation-020
overview: Close full project-audit backlog and ship minor 0.2.0 with release ritual, security hardening, and structural splits.
status: draft
approvedAt: none
branch: feature/F010-audit-remediation-020
shipped: none
version: none
features:
  - F-010
bugs:
  - BUG-20261203-195555-001
todos:
  - id: pr1-release-docs
    content: VERSIONING, drops/0.2, trace + release:rollup, Architecture/README, URL+TTL, unreleased notes, F-010 acceptance, normalize prior plan YAML front matter
    status: pending
  - id: pr2-security
    content: App Check, contact profanity function, Hosting headers, pending-by-default deeds
    status: pending
  - id: pr3-splits
    content: Split AdminPage, HomePage, campaignRepository, CampaignContext
    status: pending
  - id: ship-020
    content: Mark completed; release:rollup to 0.2.0; verify unit+integ
    status: pending
isProject: false
---

# Plan: Audit remediation & 0.2.0 release

- **Status:** Planned
- **Date:** 2026-12-03
- **Feature:** `F-010` (acceptance file authored at implementation start)

## User Story

As a campaign operator, I want the project-audit findings closed and a clean 0.2.0 release ritual, so that the live site matches Architecture claims, docs stay truthful, and large pages are maintainable.

## Version & branch

- **Version:** `0.1.0` → **`0.2.0`** (minor — includes structural splits; not a patch)
- **Branch:** `feature/F010-audit-remediation-020` off `main`
- **Already done (unreleased note only):** prototype admin passcode removed (`bugs/BUG-20261203-195555-001-remove-prototype-admin-passcode.md`, `tests/unit/f-005-admin-auth.test.ts`)

## Acceptance criteria

1. Given public `goodDeeds` / `contactEnquiries` writes, when App Check is enabled with `VITE_FIREBASE_APP_CHECK_SITE_KEY`, then the client attaches `X-Firebase-AppCheck` and Firestore rejects unauthenticated app traffic when enforcement is on; Architecture/docs match.
2. Given a contact enquiry with profane text, when created in Firestore, then a Cloud Function hides or flags it server-side (parity with deeds).
3. Given Firebase Hosting, when responses are served, then CSP / `X-Content-Type-Options` / `Referrer-Policy` / frame ancestors headers are set in `firebase.json`.
4. Given Dev Console release rules, when the release ritual is wired, then `docs/VERSIONING.md`, `docs/releases/unreleased/*.md` fragments, and `npm run release:rollup` / `npm run trace` exist; App version becomes `0.2.0` via rollup (do not hand-edit `package.json` / `docs/RELEASES.md` on the feature branch until rollup).
5. Given stale docs, when Architecture + README + plans index are refreshed, then PNG logos, Socials/GA4/CI, Firebase-first runtime, real snapshot TTLs (30s map / 60s site-content), and plan `1704` are documented; URL canon is `https://gooddeed.day`.
6. Given existing stamped plans under `docs/plans/` that lack Dev Console YAML front matter, when PR1 lands, then every implementation plan (excluding `README.md`) has valid YAML front matter (`status: completed` for shipped slices; `features` / dates preserved from the markdown header) and still passes `validate_artifact` / rollup expectations.
7. Given god files, when splits land, then `AdminPage.tsx` is a thin tab shell under `src/pages/admin/*`; Home sections live under `src/pages/home/*`; `campaignRepository.ts` is split into persistence / submit-validate / dashboard modules; `CampaignContext.tsx` exposes focused hooks without behavior change; unit+integ stay green.

## Contract

Stacked PRs on `feature/F010-audit-remediation-020`:

1. **PR1 — Docs + release ritual** — `VERSIONING.md`, `docs/drops/0.2.md`, `trace` + `release:rollup` scripts, Architecture/README/plans index, URL+TTL sync, unreleased passcode bullet, author `F-010` acceptance with linked proofs, and **normalize prior plans**: add Dev Console YAML front matter to all existing `docs/plans/YYYYMMDD-*.md` files (map markdown `Status: Complete` → `status: completed`; keep Feature / Date; do not rewrite AC body text).
2. **PR2 — Security** — App Check client token → existing `X-Firebase-AppCheck` headers; `onContactEnquiryCreated` profanity; Hosting security headers; pending-by-default deeds + function promote; extend F-003/F-004 ACs as needed.
3. **PR3 — Structure** — Split Admin tabs, Home sections, campaign repository modules, CampaignContext hooks (behavior-preserving).
4. **Ship** — Plan status `completed` → `npm run release:rollup` → **0.2.0**.

## Out of scope

- Project RAG entitlement / org overlay trust
- Full Playwright expansion beyond broken flows
- Bulk unused-asset prune unless touched

## Verification commands

- `npm test`
- `npm run test:integ`
- `npm run trace -- --check-integrity` (once wired)
- `npm run release:rollup` (ship step only)
