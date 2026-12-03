---
{
  "id": "F-005",
  "title": "Padlock-Gated Admin CMS & Media Uploads",
  "status": "ready",
  "userStory": "As a non-developer campaign administrator, I want a padlock-gated Admin console to upload logos, photos, and PDFs, embed YouTube/Vimeo videos, and publish content, so that I can manage the site without editing code.",
  "criteria": [
    {
      "id": "5.1",
      "text": "Given YouTube/Vimeo links, image sources, and uploaded files, when the media helper validates and normalizes them, then safe embed URLs and allowed image/PDF sizes pass while unsafe protocols and oversized files are rejected.",
      "tests": [
        "tests/unit/f-005-admin-cms.test.ts"
      ]
    },
    {
      "id": "5.2",
      "text": "Given the CMS repository helpers, when an admin adds, toggles published/draft status, or deletes statements, organisations, media releases, coverage, and resources, then state updates cleanly and persists.",
      "tests": [
        "tests/unit/f-005-admin-cms.test.ts"
      ]
    }
  ]
}
---

# F-005 — Padlock-Gated Admin CMS & Media Uploads

**User story:** As a non-developer campaign administrator, I want a padlock-gated Admin console to upload logos, photos, and PDFs, embed YouTube/Vimeo videos, and publish content, so that I can manage the site without editing code.

This file is the UAT specification. Linked unit / integ / UAT files prove the ACs.

### 5.1
- **Given** YouTube/Vimeo links, image sources, and uploaded files
- **When** the media helper validates and normalizes them
- **Then** safe embed URLs and allowed image/PDF sizes pass while unsafe protocols and oversized files are rejected

### 5.2
- **Given** the CMS repository helpers
- **When** an admin adds, toggles published/draft status, or deletes statements, organisations, media releases, coverage, and resources
- **Then** state updates cleanly and persists
