# Architecture — Good Deed Day (Australia)

Living high-level architecture for Good Deed Day (`14 December — Be the Light. Do Good.`).

## Architectural Decision: Quota-Efficient "Snapshot + Write-Log" on Google Firebase (Blaze)

This project uses the existing **React 19 + TypeScript + Vite** frontend (`src/`) paired with the **Google Firebase (Blaze)** backend & hosting stack:

- **Firebase Hosting:** Global HTTPS CDN, SPA fallback rewrites, and static delivery of bundled SVG/PDF/PNG logos, posters, and hero imagery (`public/assets/`, `public/images/`).
- **Cloud Storage for Firebase:** Stores non-dev `/admin` file uploads (`cms/logos/`, `cms/photos/`, `cms/resources/`) for organisation logos, leader headshots, and printable PDFs, protected by `storage.rules` (`admin`/`editor` claims, 10 MB cap, MIME allow-list). Blaze includes 5 GB storage and 1 GB/day egress free.
- **Cloud Firestore (Snapshot + Write-Log Pattern):**
  - **2 Public Snapshot Documents (`publicSnapshots/map-{year}`, `publicSnapshots/site-content`):** Collapses all public reads to **2 reads per visitor** (cached on the client with TTL: 3 minutes for the map, 15 minutes for site content). No public `onSnapshot()` listeners.
  - **0-Read Static Locations:** Australian suburbs and postcodes (`src/data/australianLocations.ts` / static CDN JSON) are bundled locally rather than queried from Firestore; `publicSnapshots/map-{year}` stores only `{ localityId: count }`.
  - **Create-Only Write-Log (`goodDeeds`, `contactEnquiries`):** Public submissions write directly once via `firestore.rules` (strict schema, enum, length, and App Check enforcement) and are never publicly readable.
  - **Periodic Rollup (`scripts/rollup-map-snapshot.mjs`):** Runs via GitHub Actions (or Cloud Scheduler / Cloud Functions v2) to incrementally read only new `goodDeeds` since `systemMeta/rollup-{year}.lastProcessedAt` and update `publicSnapshots/map-{year}` in **1 write**.
- **Firebase Authentication:** Email/password + custom claims (`admin`, `editor`) protecting `/admin` (triggered via the discreet top-right padlock icon), Firestore CMS writes, and Cloud Storage uploads.
- **Firebase App Check:** Protects public endpoints (`goodDeeds`, `contactEnquiries`) against automated bots without requiring user login or membership.

### Why This Architecture
1. **Zero barrier to participation:** Public visitors can view all pages, download resources, and log good deeds without creating an account.
2. **Privacy-by-design:** Raw `goodDeeds` and `contactEnquiries` records are write-only for the public and never read directly by browsers. The public dashboard reads only `publicSnapshots/map-{year}` (suburb/postcode-level counts + national totals).
3. **Spark Free-Tier & Traffic-Spike Safe:** Keeps 10,000 visitors + 5,000 deeds/day under 50% of Firebase's 50K reads / 20K writes daily free quota, while allowing seamless upgrade to Blaze + Cloud Functions v2 for national media launches.
4. **Clean Prototype-to-Production Boundary:** All UI components read/write through `src/context/CampaignContext.tsx` and `src/services/campaignRepository.ts`, with `src/services/firebaseSnapshotAdapter.ts` providing the quota-efficient Firebase Snapshot + Write-Log adapter.

### Quota Comparison (Spark Free Tier: 50,000 reads/day · 20,000 writes/day)

| Design | 10,000 visitors + 5,000 deeds/day | Fits Free Tier? |
| --- | --- | --- |
| Naive per-doc collections (`onSnapshot` + autocomplete queries) | ~1,000,000+ reads, 10,000 writes | No (20× over) |
| **Snapshot + Write-Log (2 Snapshot Docs + TTL + Rollup)** | **~25,000 reads, ~5,300 writes** | **Yes (under 50%)** |

## Project Layout

| Path | Role |
| --- | --- |
| `src/styles/tokens.css`, `src/index.css` | Official brand palette (`#073E48`, `#F5AE13`, `#FFF9EE`, `#FFF0C6`, `#08252D`), typography scale, print & reduced-motion rules |
| `src/components/BrandLogo.tsx`, `public/assets/logos/` | Approved Good Deed Day sun + heart + teal horizon SVG logo variations |
| `src/components/Header.tsx`, `src/components/Footer.tsx` | Global announcement bar, sticky nav, mobile drawer, deep teal footer |
| `src/components/AustraliaMap.tsx` | Midnight teal projected SVG map of Australia (including Tasmania) with intensity-scaled golden points of light |
| `src/data/australianLocations.ts` | Curated Australian postcode & locality reference dataset (`lat`, `lng`, `state`) — 0 Firestore reads |
| `src/data/australiaMapPaths.ts` | Coordinate-projected state & territory SVG boundaries (`projectLatLng`) |
| `src/services/campaignRepository.ts` | Prototype `localStorage` repository + isolated demo seed |
| `src/services/firebaseSnapshotAdapter.ts` | Quota-efficient Firebase Snapshot + Write-Log adapter with client TTL caching |
| `scripts/rollup-map-snapshot.mjs` | Spark-compatible incremental rollup script (`goodDeeds` -> `publicSnapshots/map-{year}`) |
| `firestore.rules`, `firestore.indexes.json`, `firebase.json` | Firebase Hosting, composite index, and strict security rules configuration |
| `src/pages/` | `HomePage` (14 sections), `MediaPage`, `ResourcesPage`, `LightUpAustraliaPage`, `ContactPage`, `VisionPage`, `LegalPage`, `AdminPage` |
| `docs/plans/` | Implementation plans and acceptance criteria |

## Hard Rules

1. **No direct public writes to `publicSnapshots` or `systemMeta`:** `firestore.rules` (authored via the `firestore-rules-author` specialist subagent) must deny public writes to `publicSnapshots/*` and all access to `systemMeta/*`; public submissions write only to `goodDeeds` and `contactEnquiries` under strict schema/App Check rules.
2. **No fabricated endorsements or logos:** Never publish unapproved `StatementsOfSupport`, `SupportingOrganisations`, or provisional launch details as confirmed.
3. **No personal data in public map:** Never collect or display street addresses, names, or contact details for Good Deed logging.
4. **Demo vs Production separation:** Demonstration seed data must be disabled and cleared before public launch.

## Data & Collections (Firestore Target Schema)

- `publicSnapshots/map-{campaignYear}`: `{ campaignYear, totalDeeds, communitiesIlluminated, statesParticipating, stateBreakdown, countsByLocality, updatedAt }`
- `publicSnapshots/site-content`: `{ settings, statements, organisations, mediaReleases, mediaCoverage, resources, updatedAt }`
- `systemMeta/rollup-{campaignYear}`: `{ lastProcessedAt, totalProcessed, updatedAt }` *(Admin SDK / rollup job only)*
- `goodDeeds/{id}`: `{ campaignYear, createdAt, postcode, localityId, state, category, description?, status, moderationStatus }`
- `statementsOfSupport/{id}`: `{ fullName, position, organisation, photoUrl?, statement, videoUrl?, status, displayOrder }`
- `supportingOrganisations/{id}`: `{ name, logoUrl?, website?, category, status, displayOrder }`
- `mediaReleases/{id}`: `{ title, slug, summary, fullContent, publishedAt, imageUrl?, pdfUrl?, status }`
- `mediaCoverage/{id}`: `{ title, organisation, publishedAt, mediaType, externalUrl, status }`
- `campaignResources/{id}`: `{ title, category, description, fileFormat, downloadUrl, status }`
- `contactEnquiries/{id}`: `{ createdAt, fullName, organisation?, position?, email, phone?, category, message, statementText?, websiteUrl?, consentAccepted }`
- `campaignSettings/current`: `{ campaignYear, campaignDateLabel, launchDateLabel, launchTimeLabel, launchLocationLabel, launchIsProvisional, showStoryVideo, storyVideoUrl, showSocialSection, socialLinks, initiatingAttribution }`
