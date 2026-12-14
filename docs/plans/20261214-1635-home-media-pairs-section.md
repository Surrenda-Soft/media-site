---
name: home-media-pairs-section
overview: Add a configurable landing page section between Founding Members and The Good Deed Day Story supporting 0 to 3 horizontal sets of side-by-side portrait video and PDF document, hidden when empty with dynamic alternating section backgrounds.
status: completed
approvedAt: "2026-12-14T16:35:00+11:00"
branch: feat/f022-home-media-pairs
shipped: none
version: none
features:
  - F-022
bugs: []
todos:
  - id: types-and-helpers
    content: Add HomeMediaPairItem, homeMediaPairs settings field, isSafeDocumentUrl, normalizeHomeMediaPairs, and resolveHomeSectionBackgrounds
    status: completed
  - id: admin-media-pairs-ui
    content: Add Homepage Featured Video & PDF Sets card (3 sets with video URL, PDF URL/upload, label) in AdminPage.tsx
    status: completed
  - id: home-media-pairs-section
    content: Render configurable 0..3 horizontal sets between Founding Members and The Good Deed Day Story with dynamic section backgrounds in HomePage.tsx
    status: completed
  - id: verify-f022
    content: Add unit and Playwright UAT tests and run full verification suite
    status: completed
isProject: false
---

# Feature Plan: Homepage Portrait Video & PDF Pairs Section (F-022)

- **Status:** Complete
- **Date:** 2026-12-14
- **Feature:** `F-022`

## User Story

As a campaign administrator for Good Deed Day, I want to configure 0 to 3 portrait video and PDF document pairs in Admin Settings that render horizontally between Founding Members and The Good Deed Day Story, so that visitors can watch featured portrait videos alongside their supporting PDFs while keeping the page clean and alternating backgrounds balanced when none are configured.

## Acceptance Criteria

- **22.1 (Settings Model & Helpers):** `CampaignSettings` supports `homeMediaPairs?: HomeMediaPairItem[]` (`{ videoUrl, pdfUrl, pdfLabel? }`) with 3 empty items in `DEFAULT_SETTINGS`; `isSafeDocumentUrl`, `normalizeHomeMediaPairs`, and `resolveHomeSectionBackgrounds` are exported from `src/services/campaignRepository.ts`.
- **22.2 (Admin Configuration):** `AdminPage.tsx` Settings tab provides a `"Homepage Featured Video & PDF Sets"` card with 3 optional sets (`Set 1`–`Set 3`), each supporting Portrait Video URL (with live embed validation), PDF Document URL + `"Upload PDF"` (`uploadCmsAsset(..., 'resources', session)`) + `"Clear"`, and optional PDF button label.
- **22.3 (HomePage Placement & Horizontal Side-by-Side Layout):** `HomePage.tsx` renders `home-media-pairs-section` directly between Section 02 (`Founding Members`) and Section 03 (`The Good Deed Day Story`), displaying 1–3 configured sets horizontally (`home-media-pairs-row`) with portrait video on the left and matching-height PDF preview + open-in-new-tab button on the right, sized to fit the content cleanly.
- **22.4 (Empty Hide & Dynamic Section Backgrounds):** When 0 sets have a valid video or PDF configured, `home-media-pairs-section` is not rendered, Section 03 (`home-story-section`) uses `section-ivory`, and Section 04 (`home-power-section`) adjusts via `resolveHomeSectionBackgrounds` (`section-white` when Story is shown, `section-ivory` when hidden). When 1–3 sets are rendered, `home-media-pairs-section` uses `section-ivory` and Section 03 uses `section-white`.
- **22.5 (Test Pyramid Verification):** Unit tests (`tests/unit/f-022-home-media-pairs.test.ts`) and Playwright UAT (`tests/uat/f-022-home-media-pairs.spec.ts`) verify helpers, Admin UI, empty-hide behavior, 3-set horizontal side-by-side geometry, and dynamic backgrounds; `npm test`, `npm run test:integ`, `npm run lint`, `npx tsc -b`, and `npm run test:uat` pass.

## Contract

- `HomeMediaPairItem`: `{ videoUrl: string; pdfUrl: string; pdfLabel?: string }`
- `CampaignSettings.homeMediaPairs?: HomeMediaPairItem[]`
- Helpers in `src/services/campaignRepository.ts`: `isSafeDocumentUrl`, `normalizeHomeMediaPairs`, `resolveHomeSectionBackgrounds`

## Verification Commands

- `npm test`
- `npm run test:integ`
- `npm run lint`
- `npx tsc -b`
- `npm run test:uat`
