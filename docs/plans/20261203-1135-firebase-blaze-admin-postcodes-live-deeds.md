# Plan: Firebase Blaze Production, Admin CMS, Full AU Postcodes & Live Good Deeds Feed

- **Status:** Complete
- **Date:** 2026-12-03
- **Feature:** `F-004` (`tests/acceptance/F-004-firebase-snapshots-and-rollup.md`)

## User Story

As a Good Deed Day campaign organiser and public visitor, I want a quota-efficient Google Firebase Blaze backend, a padlock-gated non-dev Admin CMS, full Australian postcode coverage, official branding, and instant persistence and display of logged good deeds with their deed type, so that the national campaign scales safely under traffic spikes while staying easy to manage and inspiring for participants.

## Acceptance Criteria

- **4.1:** Given `publicSnapshots/map-2026` and `publicSnapshots/site-content`, when the frontend loads public data via `src/services/firebaseSnapshotAdapter.ts`, then public reads collapse to 2 TTL-cached snapshot documents and join with static `public/data/au-locations.json` (18,487 Australian localities) with zero extra Firestore reads.
- **4.2:** Given an authenticated Firebase Admin session (`admin`/`editor` claims via the discreet header padlock to `/admin`), when fetching `goodDeeds` or `contactEnquiries` or publishing CMS content/uploads, then requests send the Bearer token, respect `firestore.rules` and `storage.rules` on `good-deed-day-au` (`australia-southeast1`), and roll up new deeds atomically via Cloud Function v2 `onGoodDeedCreated`.
- **1.1 / 1.2 / 2.1 (Cross-Feature Foundation):** Official PNG logos in `public/assets/logos/` replace SVG logos, the 75%-width clickable `https://onemitzvah.org/` preview (`public/images/onemitzvah-live-preview.png`) renders above Light Up Australia, `src/data/australiaMapPaths.ts` projects the detailed GeoJSON Australia coastline, and the live feed displays **"Recent Good Deeds Logged Across Australia"** with each deed's **Deed Type badge**.

## Contract

- **Cloud Function:** `onGoodDeedCreated` in `functions/index.js` (`australia-southeast1`)
- **Snapshot Adapter & Rules:** `src/services/firebaseSnapshotAdapter.ts`, `firestore.rules`, `storage.rules`
- **Provisioning & Data:** `scripts/bootstrap-gcp-project.ps1`, `scripts/setup-firebase-backend.mjs`, `public/data/au-locations.json`, `src/data/australiaMapPaths.ts`, `src/components/AustraliaMap.tsx`
- **Shared JSON Contract (`publicSnapshots/map-2026`):**

```json
{
  "campaignYear": 2026,
  "totalDeeds": 4,
  "communitiesIlluminated": 3,
  "statesParticipating": 2,
  "stateBreakdown": { "NSW": 3, "VIC": 1 },
  "categoryBreakdown": { "Kindness": 2, "Compassion": 2 },
  "countsByLocality": { "nsw-2026-bondi": 3, "vic-3000-melbourne": 1 },
  "recentDeeds": [
    {
      "id": "deed-123",
      "localityId": "nsw-2026-bondi",
      "suburb": "Bondi Beach",
      "state": "NSW",
      "postcode": "2026",
      "category": "Kindness",
      "createdAt": "2026-12-03T00:00:00.000Z"
    }
  ],
  "updatedAt": "2026-12-03T00:00:00.000Z"
}
```

## Verification Commands

- `npm test` — 20/20 passed (`tests/campaign.test.ts`, `tests/snapshotAdapter.test.ts`, `tests/adminCms.test.ts`)
- `npm run lint` — passed (`eslint .`)
- `npm run build` — passed (`tsc -b && vite build`)
- Deployed to `good-deed-day-au`: Hosting (`https://good-deed-day-au.web.app`), Firestore rules/indexes, Storage rules, and Cloud Function v2 `onGoodDeedCreated`
