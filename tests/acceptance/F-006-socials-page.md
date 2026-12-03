---
{
  "id": "F-006",
  "title": "Socials Share Studio Page",
  "status": "ready",
  "userStory": "As a campaign participant, I want a dedicated Socials page in the main navigation bar between Resources and Contact, so that I can generate, download, and share branded Good Deed Day social cards.",
  "criteria": [
    {
      "id": "6.1",
      "text": "Given the navigation bar and router, when rendered, then Socials (/socials) appears between Resources and Contact, navigates to SocialsPage, and shows the active highlight on /socials.",
      "tests": [
        "tests/uat/f-006-socials.spec.ts"
      ]
    },
    {
      "id": "6.2",
      "text": "Given the socialsShare helper, when inspected, then 3 designs, 3 social post formats (1080x1080, 1080x1920, 1200x630), and 6 platform share links are exported with valid assets.",
      "tests": [
        "tests/unit/f-006-socials.test.ts"
      ]
    },
    {
      "id": "6.3",
      "text": "Given the Socials page, when a user switches design themes and post formats, then the live preview card and format label update immediately.",
      "tests": [
        "tests/uat/f-006-socials.spec.ts"
      ]
    },
    {
      "id": "6.4",
      "text": "Given the Socials page, when a user clicks Download image or Copy caption, then a PNG download is generated and the suggested caption is copied with confirmation.",
      "tests": [
        "tests/uat/f-006-socials.spec.ts"
      ]
    },
    {
      "id": "6.5",
      "text": "Given a selected social badge design (teal, cream, or bondi), when sharing to Facebook, LinkedIn, X, or WhatsApp, then the share URL targets /share/<design>.html whose og:image points to the matching 1200x630 badge PNG.",
      "tests": [
        "tests/unit/f-006-socials.test.ts",
        "tests/uat/f-006-socials.spec.ts"
      ]
    }
  ]
}
---

# F-006 — Socials Share Studio Page

**User story:** As a campaign participant, I want a dedicated Socials page in the main navigation bar between Resources and Contact, so that I can generate, download, and share branded Good Deed Day social cards.

This file is the UAT specification. Linked unit / integ / UAT files prove the ACs.

### 6.1
- **Given** the navigation bar and router
- **When** rendered
- **Then** `Socials` (`/socials`) appears between `Resources` and `Contact`, navigates to `SocialsPage`, and shows the active highlight on `/socials`

### 6.2
- **Given** the `socialsShare` helper
- **When** inspected
- **Then** 3 designs, 3 social post formats (`1080x1080`, `1080x1920`, `1200x630`), and 6 platform share links are exported with valid assets

### 6.3
- **Given** the Socials page
- **When** a user switches design themes and post formats
- **Then** the live preview card and format label update immediately

### 6.4
- **Given** the Socials page
- **When** a user clicks `Download image` or `Copy caption`
- **Then** a PNG download is generated and the suggested caption is copied with confirmation

### 6.5
- **Given** a selected social badge design (`teal`, `cream`, or `bondi`)
- **When** sharing to Facebook, LinkedIn, X, or WhatsApp
- **Then** the share URL targets `/share/<design>.html` whose `og:image` points to the matching `1200x630` badge PNG
