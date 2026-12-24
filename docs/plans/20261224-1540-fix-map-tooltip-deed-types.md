---
name: fix-map-tooltip-deed-types
overview: Persist per-locality deed category counts in publicSnapshots/map-{year} (categoriesByLocality) and aggregate them in local mode so clicking any lit-up region displays its deed type badge(s) even beyond the 25-item recentDeeds cap.
status: complete
approvedAt: 2026-12-24
branch: fix/map-tooltip-deed-types-by-locality
shipped: none
version: none
features:
  - F-002
  - F-004
bugs:
  - BUG-20261224-154025-002
todos:
  - id: backend-helpers
    content: Create functions/mapSnapshotHelpers.js and wire categoriesByLocality into functions/index.js and scripts/rollup-map-snapshot.mjs.
    status: done
  - id: frontend-wiring
    content: Add categories to LocalityAggregate, categoriesByLocality to MapSnapshotDocument, resolveLocalityDeedTypes helper, local repository aggregation, optimistic updates in CampaignContext, and use helper in AustraliaMap.
    status: done
  - id: tests
    content: Add unit, integration, and Playwright UAT tests covering >25 deeds and Fremantle WA 6160 tooltip badges.
    status: done
  - id: verify-dry-run
    content: Run syntax checks, unit/integ tests, lint, build, UAT, and read-only rollup dry-run.
    status: done
isProject: false
---

# fix-map-tooltip-deed-types

## User story

As a Good Deed Day visitor, I want clicking any lit-up region on the Light Up Australia map to display its deed type badge(s) regardless of how old its deed is, so that older communities like Fremantle, WA 6160 are not reduced to a generic "1 good deed" label.

## Acceptance criteria

1. Given `publicSnapshots/map-{year}` is updated by `onGoodDeedCreated`, `onGoodDeedUpdated`, `onGoodDeedDeleted`, or `scripts/rollup-map-snapshot.mjs`, when visible deeds are added, unhidden, hidden, or deleted, then `categoriesByLocality[localityId][category]` is incremented, decremented, and pruned when reaching `<= 0` (removing empty locality keys) while preserving all existing snapshot totals.
2. Given a `MapSnapshotDocument` includes `categoriesByLocality` and a locality is absent from the 25-item `recentDeeds` array, when `mapSnapshotToDashboard` and `resolveLocalityDeedTypes` run, then the tooltip displays the locality's deed type badge(s) sorted by count descending (then name ascending), while preserving `Math.max(computed, snapshot)` totals from commit `1286c51`.
3. Given an unbackfilled snapshot lacks `categoriesByLocality` (or has optimistic feed items), when `resolveLocalityDeedTypes` runs, then it falls back to / unions unique categories from `recentDeeds` for backwards compatibility.
4. Given local/prototype mode has more than 25 visible user submissions, when `buildDashboardData` runs, then non-demo localities retain their `categories` counts so older lit-up regions still show deed type badge(s); pure demo-seed localities remain without `categories`.
5. Given live Firebase mode performs optimistic submit, hide/unhide, or delete updates in `CampaignContext`, when `liveMapSnapshot` is updated optimistically, then `categoriesByLocality` stays in sync with `countsByLocality` and `recentDeeds`.
6. Given `node --check`, `npm test`, `npm run test:integ`, `npm run lint`, `npm run build`, and `npm run test:uat` are executed, then all pass with 0 errors.

## Shared JSON Contract

Additive, backwards-compatible extension on `publicSnapshots/map-{year}`:

```json
{
  "categoriesByLocality": {
    "wa-6160-fremantle": { "Kindness": 1 },
    "nsw-2026-bondi": { "Kindness": 3, "Generosity": 2 }
  }
}
```

## Verification Commands

- `node --check functions/index.js; node --check functions/mapSnapshotHelpers.js; node --check scripts/rollup-map-snapshot.mjs`
- `npm test`
- `npm run test:integ`
- `npm run lint`
- `npm run build`
- `npm run test:uat`
- `node scripts/rollup-map-snapshot.mjs --rebuild --dry-run` (read-only against `good-deed-day-au`)
