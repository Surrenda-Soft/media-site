# F-011 — Hidden Supporter Intake Page & Admin Draft Queue

- **Status:** In Progress
- **Feature ID:** `F-011`
- **Plan:** [20261205-0928-hidden-supporter-intake.md](../../docs/plans/20261205-0928-hidden-supporter-intake.md)

## User Story

As a Good Deed Day campaign organiser, I want Leaders (Statements of Support) and Supporting Organisations intake moved off `/contact` onto a hidden, non-indexed `/supportus-today-gdday` page with logo and headshot uploads that automatically create `DRAFT` entries in Admin, so invited supporters can submit details safely without public exposure until approved.

## Acceptance Criteria

- **11.1:** `/contact` only shows General, Media, Campaign Resources, and Volunteer/Partnership enquiry categories and removes Leader Support / Organisations cards and conditional fields.
- **11.2:** `/supportus-today-gdday` renders Supporting Organisation and Leader Statement intake forms and is not linked from any public navigation.
- **11.3:** `/supportus-today-gdday` is blocked from indexing via `public/robots.txt`, `firebase.json` `X-Robots-Tag: noindex, nofollow, noarchive`, and `<meta name="robots" content="noindex, nofollow" />`.
- **11.4:** Supporting Organisation form supports `Choose Logo File` upload (`<= 5 MB`, PNG/SVG/JPG/WebP) or URL paste.
- **11.5:** Leader Statement form supports `Upload Photo` headshot upload (`<= 5 MB`, PNG/SVG/JPG/WebP) or URL paste.
- **11.6:** Submissions create `contactEnquiries` documents and auto-append `status: 'draft'` entries to Admin's Supporting Organisations / Statements of Support lists without modifying `publicSnapshots/site-content`.
- **11.7:** Admin can Edit, Publish / Unpublish, and Delete auto-drafted organisations and leader statements while preserving `logoUrl` / `photoUrl`.
- **11.8:** `storage.rules` and `firestore.rules` enforce strict validation and admin-only CMS draft/snapshot access.
- **11.9:** Public homepage hides Statements of Support and Supporting Organisations sections when their published counts are 0.
