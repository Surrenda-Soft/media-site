# Plan — Good Deed Day Website Prototype & Firebase Architecture

**Date:** 2026-12-02  
**Status:** Executed (Prototype Complete)

## User Story

As a national campaign organiser for Good Deed Day (14 December),  
I want a complete, accessible, mobile-first runnable prototype with a documented Google Firebase production architecture,  
So that stakeholders can review all five primary pages, test the Light Up Australia interactive map and submission flow, and transition cleanly to production.

## Acceptance Criteria

1. **Global Shell & Branding:** Deep teal announcement bar, sticky white header with approved Good Deed Day logo, 4 nav links + prominent gold `Light Up Australia` CTA, responsive mobile menu, and deep teal footer.
2. **Homepage (14 Sections in Order):** Hero with Bondi sunrise imagery, National Day of Remembrance section, conditional Story Video (§03), Power of a Good Deed (§04), Power of Choice Darkness→Light (§05), Be Part of the Good (§06), Light Up Australia map preview (§07), Statements of Support placeholders (§08), Supporting Organisations placeholders (§09), Provisional National Media Launch (§10), Sixfold Vision (§11), Promotion & Resources (§12), conditional Social Media (§13), and Our Message to the Nation (§14).
3. **Media Centre (`/media`):** Date-ordered media releases with full-text modal, provisional launch card, media coverage filter, downloadable resources link, and media enquiries CTA.
4. **Promotion & Resources (`/resources`):** 7-category filterable resource library with downloadable SVG logos and text campaign kits, plus copyable hashtags.
5. **Light Up Australia (`/light-up-australia`):** Midnight teal projected SVG map of Australia including Tasmania, intensity-scaled golden points of light, Demo Mode vs Clean Slate toggle, accessible state/territory text summary, suburb/postcode autocomplete, 8 good deed categories, privacy notice, and backend-style confirmed submission flow.
6. **Contact (`/contact`):** 7 enquiry categories, conditional Statement of Support / Supporting Organisation fields, privacy consent checkbox, validation, and confirmation state.
7. **Supporting Pages:** `/vision` (with print/PDF), `/privacy`, `/terms`, and `/admin` (CMS & moderation preview).
8. **Firebase Architecture:** Documented in `docs/Architecture.md` with `.env.example` template (no secrets).

## Shared JSON Contract (Good Deed Submission & Aggregate)

```json
{
  "request": {
    "locationInput": "Bondi Beach 2026",
    "state": "NSW",
    "category": "Kindness",
    "description": "Optional short note"
  },
  "response": {
    "ok": true,
    "submission": {
      "id": "gd-1796200000000-abc12",
      "campaignYear": 2026,
      "postcode": "2026",
      "localityId": "nsw-2026-bondi",
      "suburb": "Bondi Beach",
      "state": "NSW",
      "lat": -33.8915,
      "lng": 151.2767,
      "category": "Kindness",
      "status": "recorded",
      "moderationStatus": "approved"
    }
  }
}
```
