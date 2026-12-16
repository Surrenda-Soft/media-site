---
name: google-drive-image-slideshow
overview: Add a cyclic 3-second right-to-left homepage image slideshow synced from Google Drive ("Good Deed Day Media") via Cloud Functions to Firebase Storage with layered download deterrence and full unit, integration, and UAT coverage.
status: completed
approvedAt: "2026-12-17T08:40:00+11:00"
branch: feat/f024-google-drive-image-slideshow
shipped: none
version: none
features:
  - F-024
bugs: []
todos:
  - id: backend-drive-sync
    content: Implement functions/driveSlideshowSync.js, scheduled & HTTPS triggers in functions/index.js, storage.rules slideshow allowlist, and backend unit/integ tests
    status: completed
  - id: frontend-slideshow-ui
    content: Implement SlideshowImageItem/CampaignSettings, MediaSlideshowSection.tsx, HomePage.tsx & AdminPage.tsx wiring, and unit/UAT tests
    status: completed
  - id: integrate-and-verify
    content: Merge swarm branches, update deploy.yml syntax check, and run full test pyramid
    status: completed
isProject: false
---

# Feature Plan: Google Drive Cyclic Image Slideshow (F-024)

- **Status:** Complete
- **Date:** 2026-12-17
- **Feature:** `F-024`

## User Story

As a Good Deed Day visitor, I want to see a cyclic right-to-left image slideshow above the OneMitzvah section populated from the private "Good Deed Day Media" Google Drive folder with download deterrence enabled, so that campaign photography stays current without exposing Drive links or encouraging casual image saving.

## Acceptance Criteria

- **24.1 (Drive Sync Backend):** `functions/driveSlideshowSync.js` lists JPEG/PNG/WebP images from `"Good Deed Day - Media"` (or explicit folder ID), diffs added/kept/removed slides (capped at 50), and `functions/index.js` exposes scheduled (`syncDriveSlideshowScheduled`, every 60 min) and Admin-authenticated HTTPS (`syncDriveSlideshowNow`) functions pinned to `gdd-automation@good-deed-day-au.iam.gserviceaccount.com`.
- **24.2 (Storage Rules):** `storage.rules` allows public read of `/cms/slideshow/{fileName}` while restricting writes to admins/service account.
- **24.3 (Cyclic 3s R→L Slideshow & Download Deterrence):** `src/components/MediaSlideshowSection.tsx` slides right-to-left every 3 seconds (`intervalMs = 3000`) in a seamless cyclic loop, pauses on hover/focus, respects `prefers-reduced-motion`, and applies layered download deterrence (`onContextMenu` prevented, transparent shield overlay, `draggable={false}`, `user-select: none`, `-webkit-touch-callout: none`).
- **24.4 (Home, Media & Socials Placement + Dynamic Background):** `HomePage.tsx` renders `home-slideshow-section` directly above `home-onemitzvah-section`, hides it when disabled or empty, and adjusts `home-onemitzvah-section` background via `resolveOneMitzvahSectionBg(hasHomeSlideshow)`. `MediaPage.tsx` renders `media-slideshow-section` (`section-white`) and `SocialsPage.tsx` renders `socials-slideshow-section` (`section-ivory`) as the last section just above the footer.
- **24.5 (Admin Configuration):** `AdminPage.tsx` adds a **Homepage Photo Slideshow (Google Drive)** card in Settings with enable toggle, heading, Drive folder name/ID, prevent-download toggle, **"Sync from Google Drive Now"** button, and slide list controls.
- **24.6 (Test Pyramid):** Unit (`tests/unit/f-024-*.test.ts`), Integration (`tests/integ/f-024-drive-slideshow-sync.test.ts` with local HTTP mock Drive v3 API), and Playwright UAT (`tests/uat/f-024-home-slideshow.spec.ts`) pass alongside `npm run lint` and `npx tsc -b`.

## Contract

- `SlideshowImageItem`: `{ id: string; url: string; alt?: string; order: number }`
- `CampaignSettings` fields: `showHomeSlideshow`, `homeSlideshowHeading`, `homeSlideshowIntervalMs`, `homeSlideshowPreventDownload`, `homeSlideshowDriveFolderName`, `homeSlideshowDriveFolderId`, `homeSlideshowImages`, `homeSlideshowSyncedAt`

## Verification Commands

- `node --check functions/index.js; node --check functions/driveSlideshowSync.js`
- `npm test`
- `npm run test:integ`
- `npm run lint`
- `npx tsc -b`
- `npm run test:uat`
