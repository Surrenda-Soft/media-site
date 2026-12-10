---
name: media-launch-visibility-toggles
overview: Add independent Admin publish checkboxes for the National Media Launch sections on Home and Media Centre pages.
status: completed
approvedAt: "2026-12-08T12:56:00+11:00"
branch: feature/F-015-media-launch-visibility-toggles
shipped: "2026-12-08"
version: 0.4.1
features:
  - F-015
bugs: []
todos:
  - id: add-flags
    content: Add showHomeMediaLaunch and showMediaPageLaunch to CampaignSettings and DEFAULT_SETTINGS
    status: completed
  - id: admin-toggles-and-gates
    content: Render Admin publish checkboxes and gate launch sections on HomePage and MediaPage
    status: completed
  - id: verify-f015
    content: Add tests/unit/f-015-launch-visibility.test.ts and verify unit/integ/lint/tsc
    status: completed
isProject: false
---

# F-015 — National Media Launch Visibility Toggles

- **Status:** Complete
- **Date:** 2026-12-08
- **Feature:** `F-015`

## User story

As a Good Deed Day campaign administrator, I want independent publish checkboxes in Admin for the Home page and Media Centre National Media Launch sections, so that I can control when each launch announcement is visible to the public.

## Acceptance criteria

1. Given `CampaignSettings`, when `DEFAULT_SETTINGS` is loaded, then `showHomeMediaLaunch` and `showMediaPageLaunch` default to `true` and persist independently in `localStorage` and Firestore `campaignSettings`.
2. Given Admin → **Launch & Section Visibility**, when an admin toggles either **Publish National Media Launch section on Home page** or **Publish National Media Launch section on Media Centre page**, then only the corresponding public section on `HomePage.tsx` or `MediaPage.tsx` is shown or hidden.

## Verification commands

```powershell
npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run test:integ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run lint; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npx tsc -b; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```
