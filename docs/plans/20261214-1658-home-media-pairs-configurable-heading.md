---
name: home-media-pairs-configurable-heading
overview: Make the Homepage Featured Video & PDF Sets section heading configurable in Admin Settings with a default of "Featured Voices & Support Statements".
status: completed
approvedAt: "2026-12-14T16:58:00+11:00"
branch: feat/f023-home-media-pairs-heading
shipped: none
version: none
features:
  - F-023
bugs: []
todos:
  - id: settings-heading-helper
    content: Add homeMediaPairsHeading to CampaignSettings, DEFAULT_HOME_MEDIA_PAIRS_HEADING, and resolveHomeMediaPairsHeading
    status: completed
  - id: admin-and-home-heading
    content: Add Section Heading input in AdminPage.tsx and render resolved heading in HomePage.tsx
    status: completed
  - id: verify-f023
    content: Extend unit and UAT tests for default and custom headings and run full verification
    status: completed
isProject: false
---

# Feature Plan: Configurable Featured Video & PDF Section Heading (F-023)

- **Status:** Complete
- **Date:** 2026-12-14
- **Feature:** `F-023`

## User Story

As a campaign administrator for Good Deed Day, I want to configure the section heading for the Featured Video & PDF Sets section in Admin Settings with a sensible default of "Featured Voices & Support Statements", so that I can tailor the heading on the landing page without code changes.

## Acceptance Criteria

- **23.1 (Settings & Default):** `CampaignSettings` includes `homeMediaPairsHeading?: string`, `DEFAULT_HOME_MEDIA_PAIRS_HEADING` equals `'Featured Voices & Support Statements'`, and `resolveHomeMediaPairsHeading(raw)` falls back to the default when empty or whitespace-only.
- **23.2 (Admin Configuration):** `AdminPage.tsx` renders a `Section Heading` input (`#set-media-pairs-heading`) inside the **Homepage Featured Video & PDF Sets** card.
- **23.3 (HomePage Rendering):** `HomePage.tsx` renders the resolved heading (`data-testid="home-media-pairs-heading"`) above the video & PDF pairs row whenever the section is visible.
- **23.4 (Verification):** Unit tests (`tests/unit/f-022-home-media-pairs.test.ts`) and Playwright UAT (`tests/uat/f-022-home-media-pairs.spec.ts`) verify both default and custom headings; `npm test`, `npm run test:integ`, `npm run lint`, `npx tsc -b`, and `npm run test:uat` pass.

## Contract

- `CampaignSettings.homeMediaPairsHeading?: string`
- `DEFAULT_HOME_MEDIA_PAIRS_HEADING = 'Featured Voices & Support Statements'`
- `resolveHomeMediaPairsHeading(raw?: string): string`

## Verification Commands

- `npm test`
- `npm run test:integ`
- `npm run lint`
- `npx tsc -b`
- `npm run test:uat`
