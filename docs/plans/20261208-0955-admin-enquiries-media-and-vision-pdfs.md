---
status: completed
features: [F-013]
---

# F-013 — Admin Enquiries Management, Media Centre Releases & Vision PDFs

- **Status:** Complete
- **Date:** 2026-12-08
- **Feature:** `F-013`

## User Story

> **As a** Good Deed Day campaign organiser and site visitor,
> **I want** the landing page to link directly to the Foundational Vision & Purpose and Story Behind the National Initiative PDFs, update Section 09 to "Partners and Supporting Organisations", and support admin enquiries management and media centre releases,
> **So that** visitors can read the official campaign PDFs in a new tab while the campaign team manages enquiries and media releases cleanly.

## Acceptance Criteria

- **13.1:** `public/documents/` includes `Good Deed Day – Foundational Vision and PurposeV4.pdf` and `Good Deed Day – The Story Behind the National Initiative – Michael J SmithV2.pdf`.
- **13.2:** `src/pages/HomePage.tsx` Section 09 eyebrow reads `Partners and Supporting Organisations`.
- **13.3:** `src/pages/HomePage.tsx` Section 02 updates `"Read Our National Vision and Statement"` to open `/documents/Good%20Deed%20Day%20%E2%80%93%20Foundational%20Vision%20and%20PurposeV4.pdf` in a new tab (`target="_blank" rel="noopener noreferrer"`) and adds `"The Story Behind the National Initiative"` directly below it opening `/documents/Good%20Deed%20Day%20%E2%80%93%20The%20Story%20Behind%20the%20National%20Initiative%20%E2%80%93%20Michael%20J%20SmithV2.pdf` in a new tab (`target="_blank" rel="noopener noreferrer"`).
- **13.4:** `/vision` route in `src/App.tsx` and the `National Vision & Statement` link in `src/components/Footer.tsx` remain intact.

## Contract

- Static PDF assets served from `public/documents/`:
  - `/documents/Good%20Deed%20Day%20%E2%80%93%20Foundational%20Vision%20and%20PurposeV4.pdf`
  - `/documents/Good%20Deed%20Day%20%E2%80%93%20The%20Story%20Behind%20the%20National%20Initiative%20%E2%80%93%20Michael%20J%20SmithV2.pdf`

## Verification Commands

```powershell
npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run lint; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npx tsc -b; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```
