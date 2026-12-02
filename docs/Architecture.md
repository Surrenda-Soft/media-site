# Architecture — Good Deed Day (Australia)

Living high-level architecture for Good Deed Day (`14 December — Be the Light. Do Good.`).

## Architectural Decision: React + TypeScript Frontend on Google Firebase Stack

This project uses the existing **React 19 + TypeScript + Vite** frontend (`src/`) paired with the **Google Firebase** backend & hosting stack for production:

- **Firebase Hosting:** Global HTTPS CDN, SPA fallback rewrites, and fast static asset delivery.
- **Cloud Firestore:** Persistent document database for all 10 campaign collections (`goodDeeds`, `geographicAggregates`, `geographicLocations`, `statementsOfSupport`, `supportingOrganisations`, `mediaReleases`, `mediaCoverage`, `campaignResources`, `contactEnquiries`, `campaignSettings`).
- **Cloud Functions for Firebase (v2):** Server-side validation of Good Deed submissions (postcode/locality verification, rate limiting, App Check token verification, transactional increment of `geographicAggregates`), and secure dispatch of Contact Enquiries without exposing secrets in frontend code.
- **Firebase Authentication:** Email/password + custom claims (`admin`, `editor`) protecting `/admin` and Firestore CMS writes.
- **Cloud Storage for Firebase:** Stores downloadable SVG/PDF/PNG logos, posters, media releases, and approved photographs.
- **Firebase App Check:** Protects public endpoints (`submitGoodDeed`, `submitContactEnquiry`) against automated bots without requiring user login or membership.

### Why This Architecture
1. **Zero barrier to participation:** Public visitors can view all pages, download resources, and log good deeds without creating an account.
2. **Privacy-by-design:** Raw `goodDeeds` records are write-only via Cloud Functions and never read directly by the public browser. The public dashboard reads only `geographicAggregates` (suburb/postcode-level counts + national totals).
3. **Clean Prototype-to-Production Boundary:** All UI components read/write through `src/context/CampaignContext.tsx` and `src/services/campaignRepository.ts`. In prototype mode, this uses an isolated `localStorage` store with a clear Demonstration Data vs Clean Slate toggle. Swapping in the Firebase SDK adapter requires zero changes to pages or UI components.

## Project Layout

| Path | Role |
| --- | --- |
| `src/styles/tokens.css`, `src/index.css` | Official brand palette (`#073E48`, `#F5AE13`, `#FFF9EE`, `#FFF0C6`, `#08252D`), typography scale, print & reduced-motion rules |
| `src/components/BrandLogo.tsx`, `public/assets/logos/` | Approved Good Deed Day sun + heart + teal horizon SVG logo variations |
| `src/components/Header.tsx`, `src/components/Footer.tsx` | Global announcement bar, sticky nav, mobile drawer, deep teal footer |
| `src/components/AustraliaMap.tsx` | Midnight teal projected SVG map of Australia (including Tasmania) with intensity-scaled golden points of light |
| `src/data/australianLocations.ts` | Curated Australian postcode & locality reference dataset (`lat`, `lng`, `state`) |
| `src/data/australiaMapPaths.ts` | Coordinate-projected state & territory SVG boundaries (`projectLatLng`) |
| `src/services/campaignRepository.ts` | Repository adapter (Prototype `localStorage` + isolated demo seed; Stage 05 Firebase swap point) |
| `src/pages/` | `HomePage` (14 sections), `MediaPage`, `ResourcesPage`, `LightUpAustraliaPage`, `ContactPage`, `VisionPage`, `LegalPage`, `AdminPage` |
| `docs/plans/` | Implementation plans and acceptance criteria |

## Hard Rules

1. **No direct public writes to `geographicAggregates` or `goodDeeds`:** In production (Stage 05), `firestore.rules` (authored via the `firestore-rules-author` specialist subagent) must deny direct client writes to `goodDeeds` and `geographicAggregates`; all public submissions go through a validated Cloud Function.
2. **No fabricated endorsements or logos:** Never publish unapproved `StatementsOfSupport`, `SupportingOrganisations`, or provisional launch details as confirmed.
3. **No personal data in public map:** Never collect or display street addresses, names, or contact details for Good Deed logging.
4. **Demo vs Production separation:** Demonstration seed data must be disabled and cleared before public launch.

## Data & Collections (Firestore Target Schema)

- `goodDeeds/{id}`: `{ campaignYear, createdAt, postcode, localityId, state, category, description?, status, moderationStatus }`
- `geographicAggregates/{campaignYear}/localities/{localityId}`: `{ localityId, suburb, postcode, state, lat, lng, count, lastUpdated }`
- `geographicLocations/{localityId}`: `{ suburb, postcode, state, lat, lng }`
- `statementsOfSupport/{id}`: `{ fullName, position, organisation, photoUrl?, statement, videoUrl?, status, displayOrder }`
- `supportingOrganisations/{id}`: `{ name, logoUrl?, website?, category, status, displayOrder }`
- `mediaReleases/{id}`: `{ title, slug, summary, fullContent, publishedAt, imageUrl?, pdfUrl?, status }`
- `mediaCoverage/{id}`: `{ title, organisation, publishedAt, mediaType, externalUrl, status }`
- `campaignResources/{id}`: `{ title, category, description, fileFormat, downloadUrl, status }`
- `contactEnquiries/{id}`: `{ createdAt, fullName, organisation?, position?, email, phone?, category, message, consentAccepted }`
- `campaignSettings/current`: `{ campaignYear, campaignDateLabel, launchDateLabel, launchTimeLabel, launchLocationLabel, launchIsProvisional, showStoryVideo, storyVideoUrl, showSocialSection, socialLinks, initiatingAttribution }`
