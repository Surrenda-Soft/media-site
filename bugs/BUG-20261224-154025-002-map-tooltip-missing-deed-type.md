# BUG-20261224-154025-002 — map tooltip missing deed type

| Field | Value |
| --- | --- |
| Status | fixed |
| Id | BUG-20261224-154025-002 |
| Filed | 20261224-154025 |
| Area | Map / Snapshots |
| Related | F-002, F-004 |

## Summary

Clicking a lit-up region on the Light Up Australia map (e.g. Fremantle, WA 6160) displays only `"1 good deed"` with no deed type badge whenever the locality's deed(s) are older than the latest 25 deeds.

## Symptoms

- Selecting `Fremantle, WA 6160` on the live map opens a tooltip showing only `"1 good deed"` without any `.badge.badge-demo` deed category pill.
- Live read-only inspection of `publicSnapshots/map-2026` in `good-deed-day-au` showed `totalDeeds: 135`, `localities: 87`, `recentDeeds.length: 25`, `categoriesByLocality: absent`, and `70 of 87` lit-up communities missing from `recentDeeds` (including `wa-6160-fremantle`).

## Root cause analysis

1. `src/components/AustraliaMap.tsx` derived `selectedDeedTypes` exclusively by filtering `recentDeeds` for `d.localityId === selected.localityId`.
2. `publicSnapshots/map-{year}` (maintained by `functions/index.js` and `scripts/rollup-map-snapshot.mjs`) caps `recentDeeds` at 25 entries and only stored `countsByLocality: { [localityId]: count }`, without per-locality deed categories.
3. Prototype/local mode in `src/context/CampaignContext.tsx` also slices `recentDeeds` to 25 items, reproducing the same bug past 25 local submissions.

## Fix

- Add additive `categoriesByLocality: Record<string, Partial<Record<GoodDeedCategory, number>>>` to `publicSnapshots/map-{year}` so decrement-and-prune works accurately on hide/delete without scanning `goodDeeds`, preserving the 2-read snapshot architecture.
- Extract pure helpers into `functions/mapSnapshotHelpers.js` and wire into `functions/index.js` (`onGoodDeedCreated`, `onGoodDeedUpdated`, `onGoodDeedDeleted`) and `scripts/rollup-map-snapshot.mjs`.
- Extend `LocalityAggregate` (`categories`), `MapSnapshotDocument` (`categoriesByLocality`), `mapSnapshotToDashboard`, `buildDashboardData`, `CampaignContext` optimistic updates, and add `resolveLocalityDeedTypes` (with fallback union from `recentDeeds`).
- Update `AustraliaMap.tsx` to use `resolveLocalityDeedTypes(selected, recentDeeds)`.

## Prevention / lesson

Never derive historical per-entity UI metadata solely from a capped recent-activity feed (`recentDeeds.slice(0, 25)`). Maintain compact per-entity aggregate maps (`categoriesByLocality`) alongside `countsByLocality` in the snapshot document and test with >25 records across unit, integration, and UAT suites.

## Verification

- `node --check functions/index.js; node --check functions/mapSnapshotHelpers.js; node --check scripts/rollup-map-snapshot.mjs` — passed.
- `npm test` — 133/133 passed.
- `npm run test:integ` — 13/13 passed.
- `npm run lint` — 0 errors, 0 warnings.
- `npm run build` — passed (`tsc -b && vite build && node scripts/generate-route-meta.mjs`).
- `npm run test:uat` — 12/12 other specs passed; `tests/uat/f-002-deed-modal-and-safety.spec.ts` 2/2 passed after narrowing strict-mode `role="status"` selector.
- `scripts/rollup-map-snapshot.mjs --rebuild --dry-run` (read-only against `good-deed-day-au`) — produced `categoriesByLocality` for all 86 actual localities (including `wa-6160-fremantle: { "Helping someone": 1 }`) and surfaced 5 stale orphaned counts in live `map-2026` (`135` snapshot vs `130` actual `goodDeeds` docs).
