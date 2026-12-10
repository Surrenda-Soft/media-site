---
name: second-homepage-video-and-captions
overview: Add an optional second homepage video with responsive side-by-side desktop / stacked mobile layout, optional multiline captions, and bottom One Mitzvah Shorts pairing.
status: completed
approvedAt: "2026-12-09T15:16:00+11:00"
branch: feat/second-homepage-video
shipped: "2026-12-09"
version: 0.4.4
features:
  - F-016
bugs: []
todos:
  - id: second-video-settings
    content: Add storyVideoUrl2, storyVideoCaption, and storyVideoCaption2 to CampaignSettings and AdminPage
    status: completed
  - id: homepage-video-grid
    content: Render responsive side-by-side/stacked video grid with centered multiline captions and bottom One Mitzvah video pairing
    status: completed
  - id: verify-f016
    content: Add tests/unit/f-016-second-homepage-video.test.ts and verify unit/integ/lint/tsc
    status: completed
isProject: false
---

# F-016 — Second Homepage Video & Multiline Captions

- **Status:** Complete
- **Date:** 2026-12-09
- **Feature:** `F-016`

## User story

As a campaign administrator, I want to configure an optional second homepage video and optional multiline captions for both headline videos, so that visitors see both films side-by-side on desktop, stacked on mobile, with centered captions underneath.

## Acceptance criteria

1. Given `CampaignSettings`, when `storyVideoUrl2` is configured alongside `storyVideoUrl`, then Section 03 of `HomePage.tsx` renders both videos in a responsive grid (`repeat(auto-fit, minmax(min(100%, 320px), 1fr))`) side-by-side on desktop and stacked on mobile, preserving `9 / 16` portrait framing for YouTube Shorts.
2. Given `storyVideoCaption` or `storyVideoCaption2` in Admin → **Homepage Video & Social Links**, when non-blank multiline text is entered, then it renders centered below its video with `whiteSpace: 'pre-line'`, and when blank renders nothing.
3. Given the bottom **One Mitzvah** section on `HomePage.tsx`, when rendered, then the `https://onemitzvah.org/more` preview card sits side-by-side with the portrait YouTube Shorts embed (`XOM_xOFbiQM`).

## Verification commands

```powershell
npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run test:integ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run lint; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npx tsc -b; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```
