---
name: facebook-page-preview-card
overview: Add a clickable browser-framed Facebook page preview thumbnail for https://www.facebook.com/gooddeedday26/ in a new section above OneMitzvah on HomePage and above the tips section on SocialsPage.
status: completed
approvedAt: "2026-12-11T09:18:00+11:00"
branch: feat/f021-facebook-page-preview-card
shipped: none
version: none
features:
  - F-021
bugs: []
todos:
  - id: crop-facebook-preview
    content: Crop top 82% of captured Facebook screenshot to public/images/facebook-gooddeedday26-preview.png
    status: completed
  - id: facebook-preview-component
    content: Create reusable src/components/FacebookPreviewCard.tsx
    status: completed
  - id: wire-home-and-socials
    content: Add Facebook preview section above OneMitzvah on HomePage.tsx and above Tips on SocialsPage.tsx
    status: completed
  - id: verify-f021
    content: Add tests/unit/f-021-facebook-preview-card.test.ts and run unit, integ, lint, tsc, and UAT
    status: completed
isProject: false
---

# Feature Plan: Facebook Page Preview Thumbnail Card (F-021)

- **Status:** Complete
- **Date:** 2026-12-11
- **Feature:** `F-021`

## User Story

As a visitor to Good Deed Day, I want to see a clickable preview thumbnail of the official Good Deed Day Facebook page (`https://www.facebook.com/gooddeedday26/`) on both the Home page and the Socials page, so that I can preview and open the Facebook community directly.

## Acceptance Criteria

- **21.1 (Preview Asset):** `public/images/facebook-gooddeedday26-preview.png` contains a clean cropped desktop preview of `https://www.facebook.com/gooddeedday26/` without the bottom login prompt banner.
- **21.2 (Reusable Preview Card):** `src/components/FacebookPreviewCard.tsx` renders a browser-framed clickable `preview-card-link` (`target="_blank"`, `rel="noopener noreferrer"`) pointing to `https://www.facebook.com/gooddeedday26/` with `/images/facebook-gooddeedday26-preview.png` and fallback.
- **21.3 (HomePage Placement):** `src/pages/HomePage.tsx` renders a new `Community · Facebook` section with `FacebookPreviewCard` directly above the `Global Movement · onemitzvah.org` section, with alternating section backgrounds (`section-white` → `section-ivory`).
- **21.4 (SocialsPage Placement):** `src/pages/SocialsPage.tsx` renders a new `Official Community Page` section with `FacebookPreviewCard` directly above the `Use #GoodDeedDay` tips section.

## Contract

- External URL: `https://www.facebook.com/gooddeedday26/` (`FACEBOOK_PAGE_URL`)
- Preview image path: `/images/facebook-gooddeedday26-preview.png`
- Component: `src/components/FacebookPreviewCard.tsx`

## Verification Commands

- `npm test`
- `npm run test:integ`
- `npm run lint`
- `npx tsc -b`
- `npm run test:uat`
