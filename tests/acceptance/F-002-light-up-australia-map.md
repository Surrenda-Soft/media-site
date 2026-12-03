---
{
  "id": "F-002",
  "title": "Light Up Australia Map & Good Deed Logging",
  "status": "ready",
  "userStory": "As an Australian participant, I want to log a completed good deed by suburb or postcode without registering and see it illuminate the Australia map with its deed type, so that every community can contribute.",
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
      "text": "Given a good deed submission, when it is validated and stored (with rate-limiting, honeypot protection, and moderation status), then approved and pending deeds illuminate the map while hidden deeds are excluded.",
      "tests": [
        "tests/unit/f-002-locations-and-map.test.ts"
      ]
    }
  ]
}
---

# F-002 — Light Up Australia Map & Good Deed Logging

**User story:** As an Australian participant, I want to log a completed good deed by suburb or postcode without registering and see it illuminate the Australia map with its deed type, so that every community can contribute.

This file is the UAT specification. Linked unit / integ / UAT files prove the ACs.

### 2.1
- **Given** the full Australian postcodes dataset and GeoJSON state paths
- **When** a user searches or resolves any Australian suburb or postcode across all 8 states and territories
- **Then** it resolves accurately and projects within the 800x680 SVG map

### 2.2
- **Given** a good deed submission
- **When** it is validated and stored (with rate-limiting, honeypot protection, and moderation status)
- **Then** approved and pending deeds illuminate the map while hidden deeds are excluded
