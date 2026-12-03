# Plan: GA4 Campaign Analytics & Funnel Events (`G-FTSF36PD4P`)

- **Status:** Complete
- **Date:** 2026-12-03
- **Feature:** `F-007` (`tests/acceptance/F-007-campaign-analytics.md`)

## User Story

As a campaign organiser, I want Google Analytics 4 (Firebase Analytics) page views and privacy-safe custom funnel events wired across the site, so that I can measure reach, deed submissions, social card shares, resource downloads, and supporter enquiries without storing PII.

## Acceptance Criteria

- **7.1:** Given `VITE_FIREBASE_MEASUREMENT_ID` (`G-FTSF36PD4P`), when `getMeasurementId` validates it and `initAnalytics` runs in the browser, then the `gtag.js` script is injected idempotently and configured with `send_page_view: false`.
- **7.2:** Given public SPA navigation, when the route changes, then `trackPageView` emits `page_view` with `page_path` and `page_title`, while skipping `/admin` routes.
- **7.3:** Given key campaign interactions (`deed_modal_open`, `deed_logged`, `social_card_download`, `social_caption_copy`, `social_platform_share`, `resource_download`, `video_watch`, `media_release_open`, `media_coverage_click`, `enquiry_submitted`), when triggered, then `trackEvent` sends privacy-safe parameters (no PII) to `window.gtag` and safely no-ops when GA4 is unconfigured.

## Contract

- `src/services/analytics.ts`: `getMeasurementId`, `initAnalytics` (`send_page_view: false`), `trackPageView` (skips `/admin`), and `trackEvent` (10 privacy-safe funnel events, no PII)
- `src/App.tsx`: Route-level `trackPageView` integration
- Environment: `VITE_FIREBASE_MEASUREMENT_ID` (`G-FTSF36PD4P`)

## Verification Commands

- `npm test` — 36/36 passed
- `npm run test:uat` — 2/2 passed (23.0s)
- `npm run lint` — passed
- `npm run build` — passed
