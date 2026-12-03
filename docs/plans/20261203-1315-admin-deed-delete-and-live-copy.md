# Plan: Admin Deed Deletion, `onGoodDeedDeleted` Trigger & Live Copy Cleanup

- **Status:** Complete
- **Date:** 2026-12-03
- **Feature:** `F-005` (`tests/acceptance/F-005-admin-cms-and-uploads.md`)

## User Story

As a Good Deed Day administrator, I want to delete individual good deed submissions from `/admin` with automatic live map rollup, publish CMS edits via a clear **Save & Publish changes** button, and present clean live production copy across public pages, so that moderation and content updates stay accurate and free of placeholder wording.

## Acceptance Criteria

- **5.2:** Given an authenticated Admin user in `/admin` (`Good Deeds` tab), when they delete a good deed submission, then `deleteSubmission` removes it from state and Firestore (`deleteGoodDeedInFirestore`), clears the map cache, and `onGoodDeedDeleted` (`functions/index.js`) atomically decrements `publicSnapshots/map-{year}` counts and removes it from `recentDeeds`.
- **5.2 (Publish UX):** Given `/admin`, when an admin edits CMS content, then the primary action button reads **Save & Publish changes** (displaying `Publishing...` while in flight).
- **1.1 / 1.2 (Live Copy Cleanup):** Given `src/pages/HomePage.tsx`, `src/pages/ContactPage.tsx`, and `src/pages/LegalPage.tsx`, when rendered in production, then live campaign copy replaces provisional/prototype-era phrasing.

## Contract

- **Cloud Function:** `onGoodDeedDeleted` (`onDocumentDeleted` on `goodDeeds/{deedId}` in `australia-southeast1`) in `functions/index.js`
- **Frontend & Repository:** `deleteGoodDeedInFirestore` in `src/services/firebaseSnapshotAdapter.ts`, `src/services/campaignRepository.ts`, `deleteSubmission` in `src/context/CampaignContext.tsx`, `Save & Publish changes` and deed delete control in `src/pages/AdminPage.tsx`
- **Live Copy:** `src/pages/HomePage.tsx`, `src/pages/ContactPage.tsx`, `src/pages/LegalPage.tsx`
- **Tests:** `tests/unit/f-005-admin-cms.test.ts`

## Verification Commands

- `npm test` — passed
- `npm run lint` — passed
- `npm run build` — passed
