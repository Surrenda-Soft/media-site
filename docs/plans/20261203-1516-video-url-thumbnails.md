# Plan: Automatic Video Thumbnails from Video URLs

- **Status:** Complete
- **Date:** 2026-12-03
- **Feature:** `F-005` (`tests/acceptance/F-005-admin-cms-and-uploads.md`)

## User Story

As a campaign visitor browsing the Resources and Media pages, I want video resources and video coverage cards to automatically display a preview thumbnail derived from their YouTube or Vimeo URL, so that videos are visually engaging without requiring manual thumbnail uploads in Admin.

## Acceptance Criteria

- **5.3 (Catch-up):** Given an authenticated Admin user, when they add all 7 Resource categories (uploading files to Firebase Storage), Media Releases, and all 5 Media Coverage types and click **Save & Publish changes**, then `/resources` and `/media` display all published items while drafts remain hidden.
- **5.4:** Given a `Videos` resource or `Video` media coverage item with a YouTube (`watch`, `youtu.be`, `shorts`, `embed`) or Vimeo (`vimeo.com/<id>`, `player.vimeo.com/video/<id>`) URL, when rendered on `/resources` or `/media`, then the thumbnail image is derived automatically from the URL (`img.youtube.com/vi/<id>/hqdefault.jpg` or `vumbnail.com/<id>.jpg`) with a graceful icon fallback on load error.

## Contract

- `getVideoThumbnailUrl(rawUrl: string): string | null` in `src/services/mediaUpload.ts`
  - Rejects non-HTTP(S) protocols and unrecognised hosts (returns `null`).
  - Returns `https://img.youtube.com/vi/<id>/hqdefault.jpg` for YouTube URLs.
  - Returns `https://vumbnail.com/<id>.jpg` for numeric Vimeo IDs.
- `ResourcesPage.tsx` and `MediaPage.tsx` render the derived thumbnail with `onError` state fallback to `<VideoIcon />`.

## Verification Commands

- `npm test` — 29/29 passed
- `npm run test:uat` — 1/1 passed (23.2s)
- `npm run lint` — passed
- `npm run build` — passed
