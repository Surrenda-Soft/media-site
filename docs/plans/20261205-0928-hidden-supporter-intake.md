# F-011 — Hidden Supporter Intake Page (`/supportus-today-gdday`) & Admin Draft Queue

- **Status:** In Progress
- **Date:** 2026-12-05
- **Feature:** `F-011` ([F-011-hidden-supporter-intake.md](../../tests/acceptance/F-011-hidden-supporter-intake.md))
- **Git Policy:** Leave all changes uncommitted on `feature/F-011-hidden-supporter-intake` for user diff review and local smoke test.

## User Story

> **As a** Good Deed Day campaign organiser,
> **I want** Leaders (Statements of Support) and Supporting Organisations intake moved off `/contact` onto a hidden, non-indexed page at `/supportus-today-gdday` with logo and headshot photo uploads that automatically create `DRAFT` entries in the Admin lists,
> **So that** invited leaders and organisations can submit their details and artwork directly while only authorised admins can edit, publish, unpublish, or delete them before anything appears publicly.

## Acceptance Criteria

- **11.1:** `/contact` removes `Leader Support` and `Organisations` quick cards, category options (`Statement of Support`, `Faith and community leader participation`, `Supporting organisation`), and conditional statement/website fields.
- **11.2:** `/supportus-today-gdday` renders the hidden Supporter Intake page with **Supporting Organisation** and **Leader — Statement of Support** forms, unlinked from Header, Footer, Contact, and all public navigation.
- **11.3:** Search engine no-index protection via `public/robots.txt`, `firebase.json` `X-Robots-Tag: noindex, nofollow, noarchive`, and `<meta name="robots" content="noindex, nofollow" />` on `/supportus-today-gdday`.
- **11.4:** Supporting Organisation form includes `Upload Logo (PNG, SVG, JPG, WebP) or Paste URL` (`Choose Logo File` + URL input) validating `<= 5 MB` image types.
- **11.5:** Leader Statement form includes `Headshot Photo (optional)` (`Upload Photo` + URL input) validating `<= 5 MB` image types.
- **11.6:** Submitting either form records a `contactEnquiries` entry and automatically appends a `status: 'draft'` item to Admin's Supporting Organisations or Statements of Support list (via `onContactEnquiryCreated` Cloud Function in Firebase mode and `submitEnquiryToStore` in prototype mode), without updating `publicSnapshots/site-content`.
- **11.7:** Submitted `DRAFT` entries in Admin support **Edit**, **Publish / Unpublish**, and **Delete**, preserving uploaded `logoUrl` / `photoUrl`.
- **11.8:** `storage.rules` restricts public uploads to `create`-only `<= 5 MB` images under `/submissions/{logos,photos}/...`; `firestore.rules` validates optional `orgCategory`, `logoUrl`, `photoUrl` on `contactEnquiries` while keeping `campaignSettings/admin-drafts` and `publicSnapshots/site-content` admin-only.
- **11.9:** Public homepage hides the Statements of Support section when there are 0 published statements and hides the Supporting Organisations section when there are 0 published organisations, with no public intake CTA links.

## Contract

- `ContactEnquiry` & `SubmitEnquiryInput`: optional `orgCategory?: string`, `logoUrl?: string`, `photoUrl?: string`.
- Public upload path: `submissions/{logos,photos}/{timestamp}-{rand}-{filename}`.
- Cloud Function `onContactEnquiryCreated` (`australia-southeast1`) writes `draft` entries into `campaignSettings/admin-drafts` (never `publicSnapshots/site-content`).

## Verification Commands

```powershell
npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run lint; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npx playwright test tests/uat/
```
