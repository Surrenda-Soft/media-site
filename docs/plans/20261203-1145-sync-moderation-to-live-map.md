# Plan — Sync Good Deed Moderation Approvals & Hides to Live Map

**Date:** 2026-12-03  
**Status:** Complete

## User Story

As a Good Deed Day administrator moderating submissions in `/admin`,  
I want approving or hiding a logged good deed to immediately update the live Australia map and Recent Good Deeds feed,  
So that approved deeds always appear on the map and hidden deeds are immediately removed.

## Acceptance Criteria

1. `functions/index.js` exports `onGoodDeedUpdated` (`onDocumentUpdated` on `goodDeeds/{deedId}` in `australia-southeast1`) to atomically update `publicSnapshots/map-{year}` when `moderationStatus` transitions to/from `'hidden'`.
2. `src/context/CampaignContext.tsx` always uses live snapshot data when `isLiveFirebase` is `true`, and `moderateSubmission` clears the map cache + updates `liveMapSnapshot` optimistically + persists to Firestore.
3. `scripts/rollup-map-snapshot.mjs --rebuild` recomputes `publicSnapshots/map-{year}` from all non-hidden `goodDeeds`.
4. `npm test`, `npm run lint`, and `npm run build` pass with 0 errors, and `functions` + `hosting` deploy cleanly to `good-deed-day-au`.
