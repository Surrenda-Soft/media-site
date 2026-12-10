---
name: reorder-home-light-up-and-statements
overview: Move Light Up Australia and Statements of Support sections directly above We Have a Choice on HomePage.tsx.
status: completed
approvedAt: "2026-12-10T22:24:00+11:00"
branch: feat/reorder-home-light-up-and-statements
shipped: none
version: none
features:
  - F-018
bugs: []
todos:
  - id: reorder-sections
    content: Move Section 07 (Light Up Australia) and Section 08 (Statements of Support) above Section 05 (We Have a Choice) in src/pages/HomePage.tsx
    status: completed
  - id: verify-f018
    content: Verify npm test, npm run lint, and npx tsc -b
    status: completed
isProject: false
---

# F-018 — Reorder HomePage Light Up Australia & Statements Above Choice

- **Status:** Complete
- **Date:** 2026-12-10
- **Feature:** `F-018`

## User story

As a campaign organiser, I want **Let the Light Grow Across Australia** and **Standing Together as a Nation** positioned directly above **We Have a Choice** on the landing page, so that visitors see national participation and leader support higher up the page.

## Acceptance criteria

1. Given `src/pages/HomePage.tsx`, when rendered, then **Let the Light Grow Across Australia** (`LIGHT UP AUSTRALIA`) appears immediately before **Standing Together as a Nation** (`STATEMENTS OF SUPPORT`), and both appear directly above **We Have a Choice** (`THE POWER OF CHOICE`).
2. Given the reordered sections, when unit tests, lint, and TypeScript checks run, then all checks pass with zero regressions.

## Verification commands

```powershell
npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run test:integ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run lint; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npx tsc -b; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```
