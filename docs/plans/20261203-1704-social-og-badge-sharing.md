# Plan: Socials OG Badge Sharing (`/share/<design>.html`)

- **Status:** Complete
- **Date:** 2026-12-03
- **Feature:** `F-006` (`tests/acceptance/F-006-socials-page.md`)

## User Story

As a campaign participant sharing my good deed on Facebook, LinkedIn, X, or WhatsApp, I want the share link to carry Open Graph metadata for the exact badge design I selected (`teal`, `cream`, or `bondi`), so that social platforms preview and post the matching Good Deed Day badge.

## Acceptance Criteria

- **6.5:** Given a selected social badge design (`teal`, `cream`, or `bondi`), when sharing to Facebook, LinkedIn, X, or WhatsApp, then the share URL targets `/share/<design>.html` whose `og:image` points to the matching `1200×630` badge PNG (`public/images/social/share-<design>.png`), and mobile Web Share (`navigator.share({ files })`) is available when supported.

## Verification Commands

- `node scripts/generate-social-og-images.mjs` — passed (generated 3 PNGs)
- `npm test` — 42/42 passed
- `npm run test:integ` — 4/4 passed
- `npm run test:uat` — 3/3 passed (22.5s)
- `npm run lint` — passed
- `npm run build` — passed
