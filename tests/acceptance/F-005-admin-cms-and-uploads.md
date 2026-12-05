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
      "text": "Given the CMS and deed moderation helpers, when an admin adds, toggles published/draft status, or deletes statements, organisations, media releases, coverage, resources, or good deeds via deleteSubmissionFromStore and onGoodDeedDeleted, then state updates cleanly and persists.",
      "tests": [
        "tests/unit/f-005-admin-cms.test.ts",
        "tests/integ/f-004-snapshot-and-functions.test.ts"
      ]
    },
    {
      "id": "5.3",
      "text": "Given an authenticated Admin user, when they add all 7 resource categories, media releases, and all 5 media coverage types (with file uploads to Storage) and click Save & Publish changes, then /resources and /media display all published items while drafts stay hidden.",
      "tests": [
        "tests/unit/f-005-admin-media-resources.test.ts",
        "tests/uat/f-005-admin-media-resources.spec.ts"
      ]
    },
    {
      "id": "5.4",
      "text": "Given a YouTube or Vimeo video URL on a Video resource or Video coverage item, when rendered on the Resources or Media pages, then a thumbnail image is derived automatically from the video URL with graceful icon fallback on error.",
      "tests": [
        "tests/unit/f-005-admin-cms.test.ts",
        "tests/uat/f-005-admin-media-resources.spec.ts"
      ]
    },
    {
      "id": "5.5",
      "text": "Given CampaignSettings.showUnderConstructionBanner (default true), when toggled in Admin Settings and published, then the slim red Under Construction banner at the top of the site shows or hides accordingly.",
      "tests": [
        "tests/unit/f-005-admin-cms.test.ts"
      ]
    },
    {
      "id": "5.6",
      "text": "Given all 6 Admin Console tabs (Settings & Video, Logos & Supporters, Media & Press, Resources & Videos, Good Deeds, Enquiries), when an authenticated Admin edits settings, uploads assets, moderates deeds, or promotes enquiries and saves, then changes propagate accurately to Header, HomePage, MediaPage, ResourcesPage, LightUpAustraliaPage, and Footer while drafts stay hidden.",
      "tests": [
        "tests/uat/f-005-admin-settings-supporters.spec.ts",
        "tests/uat/f-005-admin-media-resources.spec.ts",
        "tests/uat/f-005-admin-deeds-enquiries.spec.ts"
      ]
    },
    {
      "id": "5.7",
      "text": "Given draft-safe admin persistence (campaignSettings/admin-drafts), unsaved-changes tracking, inline Edit, unified delete confirmation modal, ARIA tabpanel semantics, and mobile 390px layout, when an Admin reloads or edits on mobile or desktop, then drafts persist, unsaved changes are guarded, and zero horizontal overflow occurs.",
      "tests": [
        "tests/unit/f-004-firebase-snapshots.test.ts",
        "tests/unit/f-005-admin-cms.test.ts",
        "tests/uat/f-005-admin-settings-supporters.spec.ts"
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
- **Given** the CMS and deed moderation helpers
- **When** an admin adds, toggles published/draft status, or deletes statements, organisations, media releases, coverage, resources, or good deeds via `deleteSubmissionFromStore` and `onGoodDeedDeleted`
- **Then** state updates cleanly and persists

### 5.3
- **Given** an authenticated Admin user adding all 7 resource categories, media releases, and all 5 media coverage types (with file uploads to Storage)
- **When** **Save & Publish changes** is clicked to publish the live snapshot
- **Then** `/resources` and `/media` display all published items while drafts stay hidden

### 5.4
- **Given** a YouTube or Vimeo video URL on a Video resource or Video coverage item
- **When** rendered on the Resources or Media pages
- **Then** a thumbnail image is derived automatically from the video URL with graceful icon fallback on error

### 5.5
- **Given** `CampaignSettings.showUnderConstructionBanner` (default `true`)
- **When** toggled in Admin Settings and published
- **Then** the slim red "Under Construction" banner at the top of the site shows or hides accordingly

### 5.6
- **Given** all 6 Admin Console tabs (`Settings & Video`, `Logos & Supporters`, `Media & Press`, `Resources & Videos`, `Good Deeds`, `Enquiries`)
- **When** an authenticated Admin edits settings, uploads assets, moderates deeds, or promotes enquiries and saves
- **Then** changes propagate accurately to `Header`, `HomePage`, `MediaPage`, `ResourcesPage`, `LightUpAustraliaPage`, and `Footer` while drafts stay hidden

### 5.7
- **Given** draft-safe admin persistence (`campaignSettings/admin-drafts`), unsaved-changes tracking, inline Edit, unified delete confirmation modal, ARIA tabpanel semantics, and mobile `390px` layout
- **When** an Admin reloads or edits on mobile or desktop
- **Then** drafts persist, unsaved changes are guarded, and zero horizontal overflow occurs
