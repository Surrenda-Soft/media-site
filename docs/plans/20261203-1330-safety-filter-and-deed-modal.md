# Plan: 6-Category Safety Filter, Deed Modal & Default-Approved Deeds

- **Status:** Complete
- **Date:** 2026-12-03
- **Feature:** `F-002` (`tests/acceptance/F-002-light-up-australia-map.md`)

## User Story

As a Good Deed Day participant and campaign guardian, I want to log a good deed from a dedicated `Log My Good Deed & Light Up Australia` popup modal beneath the map with instant default-approved illumination and client + server safety filtering, so that genuine deeds appear immediately while profanity, hate speech, threats, and abuse are blocked.

## Acceptance Criteria

- **2.2 (Safety Filter — Client & Server):** Given a good deed or contact enquiry submission, when `containsProfanity` or `findProfanityInFields` runs on the client (`src/services/profanityFilter.ts`) and Cloud Function (`functions/profanityFilter.js` / `functions/index.js`), then 6 categories (swearing/profanity, sexualised/explicit content, slurs/discrimination, severe violence/self-harm/abuse, violence/threats, hate speech) including masked, leetspeak, and spaced-out variants are rejected with `PROFANITY_ERROR_MESSAGE`.
- **2.2 (Popup Modal & Default-Approved Deeds):** Given `/light-up-australia`, when a visitor clicks **Log My Good Deed & Light Up Australia** under the map, then the popup modal opens (`src/pages/LightUpAustraliaPage.tsx`), and valid submissions default to `moderationStatus: 'approved'` in `src/services/campaignRepository.ts` and `firestore.rules`.
- **3.1 (Contact Enquiry Safety):** Given `/contact`, when a visitor submits an enquiry containing blocked language, then `findProfanityInFields` in `src/pages/ContactPage.tsx` and `src/services/campaignRepository.ts` rejects the submission before persistence.

## Contract

- **Safety Filter:** `src/services/profanityFilter.ts` (`containsProfanity`, `findProfanityInFields`, `PROFANITY_ERROR_MESSAGE`) and mirrored `functions/profanityFilter.js` (`containsProfanity`) invoked in `functions/index.js`
- **Firestore Rules:** `firestore.rules` enforces `data.moderationStatus == 'approved'` on `goodDeeds` create
- **UI & Repository:** `src/pages/LightUpAustraliaPage.tsx` (`Log My Good Deed & Light Up Australia` modal & CTA), `src/components/AustraliaMap.tsx`, `src/pages/ContactPage.tsx`, `src/services/campaignRepository.ts`
- **Tests:** `tests/unit/f-002-locations-and-map.test.ts`, `tests/unit/f-003-contact-enquiries.test.ts`

## Verification Commands

- `npm test` — passed
- `npm run lint` — passed
- `npm run build` — passed
