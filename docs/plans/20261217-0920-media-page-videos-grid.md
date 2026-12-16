---
name: media-page-videos-grid
overview: Add a configurable Campaign Videos section (up to 4 rows of 2 YouTube/Vimeo videos = 8 slots) in Admin Settings and render it on the Media page above the photo slideshow with dynamic alternating backgrounds.
status: completed
approvedAt: "2026-12-17T09:20:00+11:00"
branch: feat/f025-media-page-videos-grid
shipped: none
version: none
features:
  - F-025
bugs: []
todos:
  - id: types-and-helpers
    content: Add MediaPageVideoItem, mediaPageVideosHeading/mediaPageVideos, normalizeMediaPageVideos, resolveMediaPageVideosHeading, and resolveMediaPageBottomBgs
    status: completed
  - id: admin-media-videos
    content: Add Media Page Videos (4 Rows x 2 Videos) configuration card in AdminPage.tsx
    status: completed
  - id: media-page-grid
    content: Render 2-per-row Campaign Videos section above media-slideshow-section in MediaPage.tsx
    status: completed
  - id: verify-f025
    content: Add unit and Playwright UAT tests and run full verification suite
    status: completed
isProject: false
---

# Feature Plan: Media Page Videos Grid (4 Rows × 2 Videos) (F-025)

- **Status:** Complete
- **Date:** 2026-12-17
- **Feature:** `F-025`

## User Story

As a campaign administrator for Good Deed Day, I want to configure up to 4 rows of 2 YouTube or Vimeo videos (8 slots with optional captions) in Admin Settings that render on the Media page above the photo slideshow, so that visitors can watch curated campaign videos in a clean 2-per-row layout.

## Acceptance Criteria

- **25.1 (Settings & Helpers):** `CampaignSettings` includes `mediaPageVideosHeading?: string` and `mediaPageVideos?: MediaPageVideoItem[]` (`{ url, caption? }`); `normalizeMediaPageVideos` returns 8 normalized slots, `resolveMediaPageVideosHeading` defaults to `'Campaign Videos'`, and `resolveMediaPageBottomBgs(hasMediaVideos)` adjusts the slideshow section background.
- **25.2 (Admin Configuration):** `AdminPage.tsx` adds a **Media Page Videos (4 Rows × 2 Videos)** card in Settings with heading input (`#set-media-videos-heading`) and 4 rows of 2 video slots (`#set-media-video-url-0`..`7`, `#set-media-video-caption-0`..`7`) with live embed validation and Clear buttons.
- **25.3 (Media Page Placement & 2-Per-Row Grid):** `MediaPage.tsx` renders `media-videos-section` directly above `media-slideshow-section` (after `Media Resources & Enquiries`) in a 2-column grid (`media-videos-grid`), supporting landscape (`16:9`) and portrait (`9:16`) embeds plus centered multiline captions.
- **25.4 (Empty Hide & Dynamic Backgrounds):** When 0 valid videos are configured, `media-videos-section` is hidden and `media-slideshow-section` uses `section-white`; when 1–8 videos are shown, `media-videos-section` uses `section-white` and `media-slideshow-section` uses `section-ivory`.
- **25.5 (Test Pyramid):** Unit (`tests/unit/f-025-media-page-videos.test.ts`) and Playwright UAT (`tests/uat/f-025-media-page-videos.spec.ts`) pass alongside `npm test`, `npm run test:integ`, `npm run lint`, and `npx tsc -b`.

## Contract

- `MediaPageVideoItem`: `{ url: string; caption?: string }`
- `MEDIA_PAGE_VIDEO_SLOT_COUNT = 8` (4 rows × 2 videos)
- `DEFAULT_MEDIA_PAGE_VIDEOS_HEADING = 'Campaign Videos'`

## Verification Commands

- `npm test`
- `npm run test:integ`
- `npm run lint`
- `npx tsc -b`
- `npm run test:uat`
