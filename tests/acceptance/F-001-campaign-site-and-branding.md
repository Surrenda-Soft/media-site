---
{
  "id": "F-001",
  "title": "Campaign Site, Branding & One Mitzvah Preview",
  "status": "ready",
  "userStory": "As a visitor to Good Deed Day Australia, I want a clear, accessible campaign website with official PNG branding, the Power of Choice section, and the One Mitzvah preview, so that I can understand 14 December and participate easily.",
  "criteria": [
    {
      "id": "1.1",
      "text": "Given the public asset directory, when the campaign site loads its header, footer, Bondi hero overlay, and Official Logos resources, then the official PNG logos are present and no SVG logo files remain.",
      "tests": [
        "tests/unit/f-001-branding-assets.test.ts"
      ]
    },
    {
      "id": "1.2",
      "text": "Given the homepage imagery assets, when the Bondi sunrise hero and One Mitzvah promotional preview render above Light Up Australia, then both local images exist and link safely without external framing errors.",
      "tests": [
        "tests/unit/f-001-branding-assets.test.ts"
      ]
    },
    {
      "id": "1.3",
      "text": "Given the campaign site navigation, footer, and live page copy, when visitors browse any public route, then the active nav item is highlighted, the SurrendaSoft footer attribution links externally, and no prototype placeholder copy remains.",
      "tests": [
        "tests/unit/f-001-branding-assets.test.ts"
      ]
    }
  ]
}
---

# F-001 — Campaign Site, Branding & One Mitzvah Preview

**User story:** As a visitor to Good Deed Day Australia, I want a clear, accessible campaign website with official PNG branding, the Power of Choice section, and the One Mitzvah preview, so that I can understand 14 December and participate easily.

This file is the UAT specification. Linked unit / integ / UAT files prove the ACs.

### 1.1
- **Given** the public asset directory
- **When** the campaign site loads its header, footer, Bondi hero overlay, and Official Logos resources
- **Then** the official PNG logos are present and no SVG logo files remain

### 1.2
- **Given** the homepage imagery assets
- **When** the Bondi sunrise hero and One Mitzvah promotional preview render above Light Up Australia
- **Then** both local images exist and link safely without external framing errors

### 1.3
- **Given** the campaign site navigation, footer, and live page copy
- **When** visitors browse any public route
- **Then** the active nav item is highlighted, the SurrendaSoft footer attribution links externally, and no prototype placeholder copy remains
