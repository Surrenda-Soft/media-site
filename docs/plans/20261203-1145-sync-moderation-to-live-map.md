# Plan: Sync Good Deed Moderation Approvals & Hides to Live Map

- **Status:** Complete
- **Date:** 2026-12-03
- **Feature:** `F-004` (`tests/acceptance/F-004-firebase-snapshots-and-rollup.md`)

## User Story

As a Good Deed Day administrator moderating submissions in `/admin`, I want approving or hiding a logged good deed to immediately update the live Australia map and Recent Good Deeds feed, so that approved deeds always appear on the map and hidden deeds are immediately removed.

## Acceptance Criteria

- **4.1:** Given `onGoodDeedUpdated` (`onDocumentUpdated` on `goodDeeds/{deedId}` in `australia-southeast1`), when `moderationStatus` transitions to or from `'hidden'`, then `functions/index.js` atomically updates `publicSnapshots/map-{year}` and `scripts/rollup-map-snapshot.mjs --rebuild` can recompute the snapshot from all non-hidden `goodDeeds`.
- **4.2:** Given `src/context/CampaignContext.tsx` with `isLiveFirebase === true`, when `moderateSubmission` runs, then it clears the map cache, updates `liveMapSnapshot` optimistically, and persists the `moderationStatus` change to Firestore.

## Contract

- `functions/index.js`: `onGoodDeedUpdated` Cloud Function v2 trigger on `goodDeeds/{deedId}`
- `src/context/CampaignContext.tsx`: `moderateSubmission` cache invalidation and optimistic `liveMapSnapshot` update
- `scripts/rollup-map-snapshot.mjs`: `--rebuild` CLI to recompute `publicSnapshots/map-{year}` from non-hidden `goodDeeds`

## Verification Commands

- `npm test` — passed
- `npm run lint` — passed
- `npm run build` — passed
- Deployed `functions` and `hosting` to `good-deed-day-au`
