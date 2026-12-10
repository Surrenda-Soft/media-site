---
name: third-homepage-video-and-caption
overview: Add an optional third homepage video URL and multiline caption in Admin Settings and render up to 3 videos side-by-side on desktop and stacked on mobile.
status: completed
approvedAt: "2026-12-10T22:38:00+11:00"
branch: feat/reorder-home-light-up-and-statements
shipped: none
version: none
features:
  - F-019
bugs: []
todos:
  - id: add-video3-fields
    content: Add storyVideoUrl3 and storyVideoCaption3 to CampaignSettings and DEFAULT_SETTINGS
    status: completed
  - id: admin-video3-ui
    content: Add Third YouTube or Vimeo URL and Video 3 Caption (optional) inputs in AdminPage.tsx
    status: completed
  - id: home-video3-grid
    content: Render up to 3 configured videos in responsive videoGrid with centered multiline captions in HomePage.tsx
    status: completed
  - id: verify-f019
    content: Update tests/unit/f-016-second-homepage-video.test.ts and verify unit/integ/lint/tsc
    status: completed
isProject: false
---

# F-019 — Third Homepage Video & Multiline Caption

- **Status:** Complete
- **Date:** 2026-12-10
- **Feature:** `F-019`

## User story

As a campaign administrator, I want a third optional homepage video URL and multiline caption field matching Videos 1 and 2, so that up to three headline campaign films can be displayed side-by-side on desktop and stacked on mobile with centered captions.

## Acceptance criteria

1. Given `CampaignSettings`, when `DEFAULT_SETTINGS` is loaded, then `storyVideoUrl3` and `storyVideoCaption3` default to `''` and persist in `localStorage` and Firestore `campaignSettings`.
2. Given Admin → **Homepage Video & Social Links**, when an admin enters `storyVideoUrl3` and multiline `storyVideoCaption3`, then live embed validation is displayed and both values persist.
3. Given Section 03 of `HomePage.tsx`, when 3 videos are configured with Video 1 landscape and Videos 2 & 3 portrait (Shorts), then Video 1 renders centered on top (`story-video-top-row`) and Videos 2 & 3 render aligned center side-by-side underneath (`story-video-portrait-pair`) on desktop and stacked on mobile, each preserving its centered multiline caption underneath when non-blank.
4. Given the test pyramid, unit tests (`tests/unit/f-016-second-homepage-video.test.ts`), integration tests (`npm run test:integ`), and Playwright UAT (`tests/uat/f-019-homepage-videos-and-order.spec.ts`) verify both section ordering (F-018) and the 3-video layout across desktop and mobile viewports.

## Verification commands

```powershell
npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run test:integ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run lint; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npx tsc -b; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```
