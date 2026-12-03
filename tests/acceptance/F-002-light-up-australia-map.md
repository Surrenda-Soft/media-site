---
{
  "id": "F-002",
  "title": "Light Up Australia Map & Good Deed Logging",
  "status": "ready",
  "userStory": "As a participant in Australia, I want to log a completed good deed by suburb or postcode without registering and see it illuminate the Australia map with its deed type, so that every community can contribute.",
  "criteria": [
    {
      "id": "2.1",
      "text": "Given the full Australian postcodes dataset and GeoJSON state paths, when a user searches or resolves any Australian suburb or postcode across all 8 states and territories, then it resolves accurately and projects within the 800x680 SVG map.",
      "tests": [
        "tests/unit/f-002-locations-and-map.test.ts"
      ]
    },
    {
      "id": "2.2",
      "text": "Given a good deed submission, when it is validated and stored (with rate-limiting, honeypot protection, and default approved moderationStatus), then approved deeds illuminate the map immediately while hidden deeds are excluded.",
      "tests": [
        "tests/unit/f-002-locations-and-map.test.ts"
      ]
    },
    {
      "id": "2.3",
      "text": "Given the Light Up Australia page, when a user clicks Log My Good Deed & Light Up Australia under the map, submits a valid deed in the popup modal, and clicks Close & View Map on the confirmation card, then the modal closes and the illuminated map remains visible.",
      "tests": [
        "tests/unit/f-002-locations-and-map.test.ts",
        "tests/uat/f-002-deed-modal-and-safety.spec.ts"
      ]
    }
  ]
}
---

# F-002 — Light Up Australia Map & Good Deed Logging

**User story:** As a participant in Australia, I want to log a completed good deed by suburb or postcode without registering and see it illuminate the Australia map with its deed type, so that every community can contribute.

This file is the UAT specification. Linked unit / integ / UAT files prove the ACs.

### 2.1
- **Given** the full Australian postcodes dataset and GeoJSON state paths
- **When** a user searches or resolves any Australian suburb or postcode across all 8 states and territories
- **Then** it resolves accurately and projects within the 800x680 SVG map

### 2.2
- **Given** a good deed submission
- **When** it is validated and stored (with rate-limiting, honeypot protection, and default `approved` `moderationStatus`)
- **Then** approved deeds illuminate the map immediately while hidden deeds are excluded

### 2.3
- **Given** the Light Up Australia page
- **When** a user clicks **Log My Good Deed & Light Up Australia** under the map, submits a valid deed in the popup modal, and clicks **Close & View Map** on the confirmation card
- **Then** the modal closes and the illuminated map remains visible
