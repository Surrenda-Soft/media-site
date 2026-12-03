# Plan: Toggleable "Under Construction" Top Banner

- **Status:** Complete
- **Date:** 2026-12-03
- **Feature:** `F-005` (`tests/acceptance/F-005-admin-cms-and-uploads.md`)

## User Story

As a campaign administrator, I want a slim red "Under Construction" bar across the top of the site that can be switched off from Admin Settings and published, so that I can turn the notice off in one click without a code change or redeploy.

## Acceptance Criteria

- **5.5:** Given `CampaignSettings.showUnderConstructionBanner` (default `true`), when toggled in `/admin` Settings & Video and published via **Save & Publish changes**, then the slim red "Under Construction" banner across the top of the site shows or hides accordingly.

## Contract

- `CampaignSettings.showUnderConstructionBanner: boolean` (defaults to `true` in `DEFAULT_SETTINGS`).
- `Header.tsx` renders the red `constructionBar` above `announcementBar` when `store.settings.showUnderConstructionBanner` is true.
- `AdminPage.tsx` Tab 1 (`Settings & Video`) provides a checkbox to toggle `showUnderConstructionBanner`.

## Verification Commands

- `npm test` — 33/33 passed
- `npm run lint` — passed
- `npm run build` — passed
