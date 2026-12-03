---
{
  "id": "F-004",
  "title": "Quota-Efficient Firebase Snapshots & Live Deed Sync",
  "status": "ready",
  "userStory": "As a campaign operator, I want public map and CMS reads collapsed into cached snapshot documents and synced automatically on deed creation and moderation, so that the site stays fast and within Firebase quotas.",
  "criteria": [
    {
      "id": "4.1",
      "text": "Given a MapSnapshotDocument with countsByLocality, recentDeeds, and categoryBreakdown, when the snapshot adapter decodes and joins it with static Australian locations, then aggregates, deed types, and client TTL caching work with zero extra location reads.",
      "tests": [
        "tests/unit/f-004-firebase-snapshots.test.ts",
        "tests/integ/f-004-snapshot-and-functions.test.ts"
      ]
    },
    {
      "id": "4.2",
      "text": "Given an authenticated Firebase Admin session, when fetching goodDeeds or contactEnquiries or updating moderationStatus, then requests send the Bearer token and decode Firestore REST payloads accurately.",
      "tests": [
        "tests/unit/f-004-firebase-snapshots.test.ts",
        "tests/integ/f-004-snapshot-and-functions.test.ts"
      ]
    },
    {
      "id": "4.3",
      "text": "Given the 60-second site-content TTL cache and Cloud Functions snapshot triggers, when site content is published or a good deed is deleted via onGoodDeedDeleted, then the local site-content cache invalidates automatically and publicSnapshots/map-2026 stays synchronized.",
      "tests": [
        "tests/unit/f-004-firebase-snapshots.test.ts",
        "tests/integ/f-004-snapshot-and-functions.test.ts"
      ]
    }
  ]
}
---

# F-004 — Quota-Efficient Firebase Snapshots & Live Deed Sync

**User story:** As a campaign operator, I want public map and CMS reads collapsed into cached snapshot documents and synced automatically on deed creation and moderation, so that the site stays fast and within Firebase quotas.

This file is the UAT specification. Linked unit / integ / UAT files prove the ACs.

### 4.1
- **Given** a MapSnapshotDocument with countsByLocality, recentDeeds, and categoryBreakdown
- **When** the snapshot adapter decodes and joins it with static Australian locations
- **Then** aggregates, deed types, and client TTL caching work with zero extra location reads

### 4.2
- **Given** an authenticated Firebase Admin session
- **When** fetching goodDeeds or contactEnquiries or updating moderationStatus
- **Then** requests send the Bearer token and decode Firestore REST payloads accurately

### 4.3
- **Given** the 60-second site-content TTL cache and Cloud Functions snapshot triggers
- **When** site content is published or a good deed is deleted via `onGoodDeedDeleted`
- **Then** the local site-content cache invalidates automatically and `publicSnapshots/map-2026` stays synchronized
