# Plan: Good Deed Day Website & Firebase Architecture

- **Status:** Complete
- **Date:** 2026-12-02
- **Feature:** `F-001` (`tests/acceptance/F-001-campaign-site-and-branding.md`)

## User Story

As a national campaign organiser for Good Deed Day (14 December), I want an accessible, mobile-first campaign website with a documented Google Firebase production architecture, so that stakeholders can review all primary pages, test the Light Up Australia interactive map and submission flow, and run cleanly in production.

## Acceptance Criteria

- **1.1:** Given the global shell and public assets, when the site renders the announcement bar, sticky header with Good Deed Day branding, 4 primary navigation links, gold `Light Up Australia` CTA, responsive mobile menu, and deep teal footer, then all navigation and branding assets display cleanly.
- **1.2:** Given the homepage and supporting routes (`/`, `/media`, `/resources`, `/light-up-australia`, `/contact`, `/vision`, `/privacy`, `/terms`, `/admin`), when visitors navigate across the 14 homepage sections and subpages, then all sections, filters, map interactions, and enquiry forms operate with accessible markup and validated state.

## Contract

- **Primary Pages:** `src/pages/HomePage.tsx` (14 ordered sections), `src/pages/MediaPage.tsx`, `src/pages/ResourcesPage.tsx`, `src/pages/LightUpAustraliaPage.tsx`, `src/pages/ContactPage.tsx`, `src/pages/VisionPage.tsx`, `src/pages/LegalPage.tsx`, `src/pages/AdminPage.tsx`
- **Architecture & Config:** `docs/Architecture.md`, `.env.example`
- **Good Deed Submission & Aggregate JSON Contract:**

```json
{
  "request": {
    "locationInput": "Bondi Beach 2026",
    "state": "NSW",
    "category": "Kindness",
    "description": "Optional short note"
  },
  "response": {
    "ok": true,
    "submission": {
      "id": "gd-1796200000000-abc12",
      "campaignYear": 2026,
      "postcode": "2026",
      "localityId": "nsw-2026-bondi",
      "suburb": "Bondi Beach",
      "state": "NSW",
      "lat": -33.8915,
      "lng": 151.2767,
      "category": "Kindness",
      "status": "recorded",
      "moderationStatus": "approved"
    }
  }
}
```

## Verification Commands

- `npm test` — passed
- `npm run lint` — passed
- `npm run build` — passed
