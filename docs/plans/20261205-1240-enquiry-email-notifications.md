# F-012 — Enquiry Email Notifications, Submitter Thank-You & One-Click Approve & Publish

- **Status:** In Progress
- **Date:** 2026-12-05
- **Feature:** `F-012` ([F-012-enquiry-email-notifications.md](../../tests/acceptance/F-012-enquiry-email-notifications.md))

## User Story

> **As a** Good Deed Day campaign organiser,
> **I want** an email sent via our SMTP setup whenever any of the 4 enquiry/intake forms is submitted — containing all submitted fields, an **Approve & Publish** link, and a deep link to the relevant `/admin` tab — plus an automatic thank-you email to the submitter,
> **So that** new submissions can be reviewed and published in one click or edited in Admin without delay.

## Acceptance Criteria

- **12.1:** `onContactEnquiryCreated` sends an admin notification email for every valid `contactEnquiries` submission (all 4 forms: Contact General/Media/Resources/Partnership, `/supportus-today-gdday` Supporting Organisation, and `/supportus-today-gdday` Leader Statement of Support) containing all submitted fields, HTML-escaped safely.
- **12.2:** For Supporting Organisation and Leader Statement submissions, the admin email includes a prominent **Approve & Publish** link backed by a signed/hashed single-use token (`systemMeta/approval-tokens-*`) and `/api/approve-submission` Cloud Function (`GET` confirmation page + `POST` atomic publish to `campaignSettings/admin-drafts` and `publicSnapshots/site-content`).
- **12.3:** Every admin notification email includes a deep link below the approval CTA to the respective Admin tab (`/admin?tab=supporters` or `/admin?tab=enquiries`), and `AdminPage.tsx` honors `?tab=`.
- **12.4:** Every non-profane submission sends a thank-you email to `enquiry.email` with exact subject `Thank you for Supporting Good Deed Day`.

## Verification Commands

```powershell
node --check functions/index.js; node --check functions/enquiryMailer.js
npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run test:integ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run lint; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npx playwright test tests/uat/
```
