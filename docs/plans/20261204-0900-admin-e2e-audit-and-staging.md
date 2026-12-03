# Plan: Admin Console E2E Test Suite, Emulator/Staging Setup & Wave 1 Usability Audit

- **Status:** Complete (Wave 1 + Wave 2 Verified)
- **Date:** 2026-12-04
- **Feature:** `F-005` (`tests/acceptance/F-005-admin-cms-and-uploads.md`)

## User Story

As a campaign administrator and QA engineer, I want end-to-end automated verification that every change across all 6 `/admin` tabs propagates to the public site (under Playwright Firebase Simulators, Firebase Local Emulators, and an isolated Staging environment), plus a comprehensive usability & defect audit, so that admins can manage content confidently without data loss or broken public views.

## Acceptance Criteria

- **5.10 (All 6 Admin Tabs E2E):** Auth lifecycle + Settings & Video + Logos & Supporters + Media & Press + Resources & Videos + Good Deeds Moderation + Contact Enquiries are all covered by deterministic Playwright UAT verifying both Admin state and public-site propagation (`Header`, `HomePage`, `MediaPage`, `ResourcesPage`, `LightUpAustraliaPage`, `Footer`, `ContactPage`).
- **5.11 (Tier 1 — Shared Firebase Simulator):** `tests/uat/helpers/firebaseSimulator.ts` provides a reusable Playwright route interceptor simulating Firebase Auth (admin/editor/non-admin/invalid), Storage (`cms/logos`, `cms/photos`, `cms/resources`), Firestore REST (`publicSnapshots/site-content`, `publicSnapshots/map-2026`, `goodDeeds`, `contactEnquiries`, `:runQuery`), and YouTube/Vimeo thumbnail stubs.
- **5.12 (Tier 2 — Firebase Local Emulators):** `firebase.json` defines `emulators` (`auth`, `firestore`, `storage`, `functions`, `ui`), and `adminAuth.ts`, `firebaseSnapshotAdapter.ts`, and `mediaUpload.ts` support optional `VITE_FIREBASE_*_EMULATOR_HOST` overrides without altering production defaults.
- **5.13 (Tier 3 — Staging Environment):** `.firebaserc` defines a `staging` project alias (`good-deed-day-au-staging`), `.env.staging.example` documents staging variables, and `docs/STAGING.md` provides an isolated provisioning, deploy, and Playwright UAT runbook.
- **5.14 (Wave 1 Audit & Wave 2 Design Concept):** All 6 Admin tabs are audited across desktop (`1440x900`), tablet (`768x1024`), and mobile (`390x844`) viewports, and a prioritized Audit Report + Wave 2 Design Concept is presented for approval before Wave 2 UI/persistence fixes begin.

## Shared Contract

- **Emulator Environment Variables (optional, unset in production):**
  - `VITE_FIREBASE_AUTH_EMULATOR_HOST` (e.g. `127.0.0.1:9099`) -> `http://<host>/identitytoolkit.googleapis.com/v1/...`
  - `VITE_FIREBASE_FIRESTORE_EMULATOR_HOST` (e.g. `127.0.0.1:8080`) -> `http://<host>/v1/projects/...`
  - `VITE_FIREBASE_STORAGE_EMULATOR_HOST` (e.g. `127.0.0.1:9199`) -> `http://<host>/v0/b/...`
- **Simulator Helper (`tests/uat/helpers/firebaseSimulator.ts`):**
  - Exports `TINY_PNG_BUFFER`, `TINY_PDF_BUFFER`, `makeJwt(email, claims)`, and `attachFirebaseSimulators(page, options?)` returning `{ bucket, goodDeeds, enquiries, getSiteContentDoc, seedDeed, seedEnquiry }`.

## Wave Execution

- **Wave 1 (This Execution):** Plan doc -> Shared Firebase Simulator -> Complete 6-tab Playwright UAT -> Local Emulator config & unit tests -> Staging alias & runbook -> Automated desktop/tablet/mobile UX & defect audit -> Verification & Wave 2 Design Concept presentation.
- **Wave 2 (After User Approval):** Implement approved UX, persistence (draft preservation), dirty-state/unsaved guard, toast visibility, inline edit/delete confirmations, and accessibility fixes.
