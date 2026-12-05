---
{
  "id": "F-011",
  "title": "Hidden Supporter Intake Page & Admin Draft Queue",
  "status": "ready",
  "userStory": "As a Good Deed Day campaign organiser, I want Leaders (Statements of Support) and Supporting Organisations intake moved off /contact onto a hidden, non-indexed page at /supportus-today-gdday with logo and headshot uploads that automatically create DRAFT entries in Admin, so invited supporters can submit details safely without public exposure until approved.",
  "criteria": [
    {
      "id": "11.1",
      "text": "Given the Contact page, when rendered, then Leader Support and Organisations cards, categories, and conditional fields are removed.",
      "tests": [
        "tests/uat/f-011-hidden-supporter-intake.spec.ts"
      ]
    },
    {
      "id": "11.2",
      "text": "Given the hidden route /supportus-today-gdday, when visited directly, then it renders Supporting Organisation and Leader Statement intake forms with noindex protection and is unlinked from public navigation.",
      "tests": [
        "tests/unit/f-011-hidden-supporter-intake.test.ts",
        "tests/uat/f-011-hidden-supporter-intake.spec.ts"
      ]
    },
    {
      "id": "11.3",
      "text": "Given the Supporting Organisation and Leader Statement forms, when a logo or headshot file is uploaded or a bare domain is entered, then an immediate preview is shown, bare domains normalise to https://, and submissions queue as DRAFT items in Admin with Edit, Publish/Unpublish, Delete, and Storage cleanup.",
      "tests": [
        "tests/unit/f-011-hidden-supporter-intake.test.ts",
        "tests/uat/f-011-hidden-supporter-intake.spec.ts"
      ]
    },
    {
      "id": "11.4",
      "text": "Given the public homepage, when 0 published Statements of Support or Supporting Organisations exist, then those sections are hidden.",
      "tests": [
        "tests/uat/f-011-hidden-supporter-intake.spec.ts"
      ]
    }
  ]
}
---

# F-011: Hidden Supporter Intake Page & Admin Draft Queue

## User Story
As a Good Deed Day campaign organiser, I want Leaders (Statements of Support) and Supporting Organisations intake moved off `/contact` onto a hidden, non-indexed page at `/supportus-today-gdday` with logo and headshot uploads that automatically create `DRAFT` entries in Admin, so invited supporters can submit details safely without public exposure until approved.

## Acceptance Criteria
### 11.1 Contact Page Cleanup
- `/contact` removes `Leader Support` and `Organisations` cards, categories, and conditional fields.

### 11.2 Hidden Non-Indexed Route
- `/supportus-today-gdday` renders intake forms with `robots.txt`, `X-Robots-Tag`, and `<meta name="robots" content="noindex, nofollow">` protection.

### 11.3 Previews, URL Normalisation, Draft Queue & Storage Cleanup
- Logo/headshot uploads show live previews, bare domain URLs normalise to `https://`, submissions auto-create `DRAFT` items in Admin supporting Edit/Publish/Unpublish/Delete, and deletion cleans up managed Firebase Storage objects.

### 11.4 Empty Homepage Section Hiding
- Homepage hides Statements of Support and Supporting Organisations sections when 0 published items exist.
