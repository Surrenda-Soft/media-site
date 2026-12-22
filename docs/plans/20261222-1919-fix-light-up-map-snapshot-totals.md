---
name: fix-light-up-map-snapshot-totals
overview: Preserve authoritative Firestore map snapshot totals on reload and add bounded retry to full Australian locations loading.
status: complete
approvedAt: 2026-12-22
branch: fix/light-up-map-snapshot-totals
shipped: none
version: none
features:
  - F-004
bugs: []
todos:
  - id: fix-snapshot-totals
    content: Preserve authoritative snapshot totals in mapSnapshotToDashboard and optimistic updates in CampaignContext.
    status: pending
  - id: retry-locations-loader
    content: Add bounded retry with backoff to loadFullAustralianLocations.
    status: pending
  - id: add-unit-tests
    content: Add unit tests for snapshot totals preservation and loader retry.
    status: pending
isProject: false
---

# fix-light-up-map-snapshot-totals

## User story

As a Good Deed Day visitor, I want the Light Up Australia national counters and map pins to reflect the full Firestore snapshot even on reload before or if `/data/au-locations.json` finishes loading, so that the tally never drops from 135 to 54.

## Acceptance criteria

1. Given a `MapSnapshotDocument` with `totalDeeds`, `communitiesIlluminated`, `statesParticipating`, and `stateBreakdown`, when `mapSnapshotToDashboard` runs while non-starter localities are not yet loaded, then `stats` preserves the authoritative snapshot totals (`Math.max(computed, snapshot)`) rather than dropping to starter-only counts.
2. Given a good deed is submitted in live Firebase mode, when `CampaignContext` optimistically updates `liveMapSnapshot`, then `communitiesIlluminated`, `stateBreakdown`, and `statesParticipating` are also updated alongside `totalDeeds` and `countsByLocality`.
3. Given `/data/au-locations.json` fails transiently on initial fetch, when `loadFullAustralianLocations` runs, then it retries up to `maxAttempts` (default 3) with bounded backoff and clears `fullLoadPromise` on failure so future calls can retry.
4. Given unit, integration, lint, and build checks are executed (`npm test`, `npm run test:integ`, `npm run lint`, `npm run build`), then all suites pass with 0 errors.
