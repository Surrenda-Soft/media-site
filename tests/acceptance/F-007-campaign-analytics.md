---
{
  "id": "F-007",
  "title": "GA4 Campaign Analytics & Funnel Events",
  "status": "ready",
  "userStory": "As a campaign organiser, I want Google Analytics 4 page views and privacy-safe custom funnel events tracked across the site, so that I can measure participation, social sharing, resource downloads, and enquiries without storing PII.",
  "criteria": [
    {
      "id": "7.1",
      "text": "Given VITE_FIREBASE_MEASUREMENT_ID, when getMeasurementId validates the G-XXXXXXXXXX format and initAnalytics runs, then gtag.js is injected idempotently with send_page_view: false.",
      "tests": [
        "tests/unit/f-007-analytics.test.ts"
      ]
    },
    {
      "id": "7.2",
      "text": "Given SPA route navigation, when the route changes, then trackPageView emits page_view for public routes and skips /admin.",
      "tests": [
        "tests/unit/f-007-analytics.test.ts"
      ]
    },
    {
      "id": "7.3",
      "text": "Given campaign funnel actions (deed modal/log, social share/download, resource/video/media engagement, enquiry submit), when triggered, then trackEvent emits typed privacy-safe parameters to window.gtag and safely no-ops if absent.",
      "tests": [
        "tests/unit/f-007-analytics.test.ts"
      ]
    }
  ]
}
---

# F-007 — GA4 Campaign Analytics & Funnel Events

**User story:** As a campaign organiser, I want Google Analytics 4 page views and privacy-safe custom funnel events tracked across the site, so that I can measure participation, social sharing, resource downloads, and enquiries without storing PII.

This file is the UAT specification. Linked unit / integ / UAT files prove the ACs.

### 7.1
- **Given** `VITE_FIREBASE_MEASUREMENT_ID`
- **When** `getMeasurementId` validates the `G-XXXXXXXXXX` format and `initAnalytics` runs
- **Then** `gtag.js` is injected idempotently with `send_page_view: false`

### 7.2
- **Given** SPA route navigation
- **When** the route changes
- **Then** `trackPageView` emits `page_view` for public routes and skips `/admin`

### 7.3
- **Given** campaign funnel actions (deed modal/log, social share/download, resource/video/media engagement, enquiry submit)
- **When** triggered
- **Then** `trackEvent` emits typed privacy-safe parameters to `window.gtag` and safely no-ops if absent
