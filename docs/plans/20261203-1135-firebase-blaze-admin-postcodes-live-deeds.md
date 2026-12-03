# Plan — Firebase Blaze Production, Admin CMS, Full AU Postcodes & Live Good Deeds Feed

**Date:** 2026-12-03  
**Status:** Complete & Deployed (`good-deed-day-au`)

## User Story

As a Good Deed Day campaign organiser and public visitor,  
I want a quota-efficient Google Firebase Blaze backend, a padlock-gated non-dev Admin CMS, full Australian postcode coverage, official branding, and instant persistence + display of logged good deeds with their deed type,  
So that the national campaign scales safely under traffic spikes while staying easy to manage and inspiring for participants.

## Acceptance Criteria

1. **Quota-Efficient Firebase Blaze Backend:**
   - Public reads collapsed to 2 cached snapshot documents (`publicSnapshots/map-2026`, `publicSnapshots/site-content`) with client TTL caching in `src/services/firebaseSnapshotAdapter.ts`.
   - Strict schema/enum/length `firestore.rules` and `storage.rules` deployed on `good-deed-day-au` (`australia-southeast1`).
   - Automated service-account provisioning scripts (`scripts/bootstrap-gcp-project.ps1`, `scripts/setup-firebase-backend.mjs`) and `.gitignore` credential protection.
2. **Padlock-Gated Non-Dev Admin CMS (`/admin`):**
   - Discreet top-right padlock icon in `src/components/Header.tsx` opens `/admin` (public footer link removed).
   - Firebase Auth (`admin`/`editor` claims) + prototype fallback gate, 6-tab CMS (`Settings & Video`, `Logos & Supporters`, `Media & Press`, `Resources & Videos`, `Good Deeds`, `Enquiries`), Cloud Storage uploads, YouTube/Vimeo embed conversion, and live `goodDeeds`/`contactEnquiries` queues.
3. **Full Australian Postcodes & Detailed Map Silhouette:**
   - 18,487 Australian localities generated into `public/data/au-locations.json` (0 Firestore reads, lazy-loaded via `loadFullAustralianLocations()`).
   - Detailed GeoJSON-projected Australia coastline (`src/data/australiaMapPaths.ts`) with concentric golden points of light (`src/components/AustraliaMap.tsx`).
4. **Official PNG Logos & One Mitzvah Preview:**
   - Official PNGs in `public/assets/logos/` used across Header (`GoodDeedLogo-Transparent-Horizontal.png`), Footer (`GoodDeedLogo-Transparent-White.png`), Bondi hero overlay (`GoodDeedLogo-Transparent-Vertical.png`), and `/resources`.
   - 75%-width clickable `https://onemitzvah.org/` promotional preview section (`public/images/onemitzvah-live-preview.png`) positioned above Light Up Australia.
5. **Live Good Deeds Persistence, Deed Type Feed & Clean Live Map UI:**
   - Cloud Function v2 `onGoodDeedCreated` (`functions/index.js`, `australia-southeast1`) atomically rolls up new `goodDeeds` into `publicSnapshots/map-2026` (`totalDeeds`, `countsByLocality`, `stateBreakdown`, `categoryBreakdown`, `recentDeeds`).
   - Frontend displays **"Recent Good Deeds Logged Across Australia"** with each deed's selected **Deed Type badge** (`category`), suburb/state/postcode, and date, with optimistic local updates and cache invalidation.
   - Live Firebase site hides `"Clean Session Mode"` / `"Prototype Mode"` badges and centers `"Select or hover any point of light to view community participation"` above the map.

## Shared JSON Contract (`publicSnapshots/map-2026`)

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

## Verification

- `npm test`: 20/20 passed (`tests/campaign.test.ts`, `tests/snapshotAdapter.test.ts`, `tests/adminCms.test.ts`).
- `npm run lint`: Passed (`eslint .`, exit code 0).
- `npm run build`: Passed (`tsc -b && vite build`, exit code 0).
- Deployed to `good-deed-day-au`: Hosting (`https://good-deed-day-au.web.app`), Firestore rules/indexes, Storage rules, and Cloud Function v2 `onGoodDeedCreated`.
