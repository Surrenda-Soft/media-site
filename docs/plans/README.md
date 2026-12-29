# Feature plans

Store durable planning notes for product slices here as markdown files.

| Convention | Example |
|------------|---------|
| Filename | `docs/plans/YYYYMMDD-HHMM-<kebab-slug>.md` |
| Contents | Header (`Status`, `Date`, `Feature`), `## User Story` (Connextra), `## Acceptance Criteria` (`N.1`, `N.2`, ...), `## Contract`, `## Verification Commands` |
| Rules | `.dev-console/project-rules.md` and `dev-console` MCP `get_task_rules` (`phase: "planning"`) |

**All future plans** use the stamped filename above. When a slice ships, promote the story and ACs into `tests/acceptance/F-NNN-*.md` using the `dev-console` MCP `scaffold_artifact` and `validate_artifact` tools (with test proofs under `tests/unit/`, `tests/integ/`, or `tests/uat/`), and mark `- **Status:** Complete` rather than deleting plan history.

## Plan Index

| Plan | Feature Spec | Date | Status |
|------|--------------|------|--------|
| [20261202-2135-good-deed-day-prototype.md](./20261202-2135-good-deed-day-prototype.md) | `F-001` ([F-001-campaign-site-and-branding.md](../../tests/acceptance/F-001-campaign-site-and-branding.md)) | 2026-12-02 | Complete |
| [20261203-1135-firebase-blaze-admin-postcodes-live-deeds.md](./20261203-1135-firebase-blaze-admin-postcodes-live-deeds.md) | `F-004` ([F-004-firebase-snapshots-and-rollup.md](../../tests/acceptance/F-004-firebase-snapshots-and-rollup.md)) | 2026-12-03 | Complete |
| [20261203-1140-power-of-choice-refresh.md](./20261203-1140-power-of-choice-refresh.md) | `F-001` ([F-001-campaign-site-and-branding.md](../../tests/acceptance/F-001-campaign-site-and-branding.md)) | 2026-12-03 | Complete |
| [20261203-1145-sync-moderation-to-live-map.md](./20261203-1145-sync-moderation-to-live-map.md) | `F-004` ([F-004-firebase-snapshots-and-rollup.md](../../tests/acceptance/F-004-firebase-snapshots-and-rollup.md)) | 2026-12-03 | Complete |
| [20261203-1150-map-tooltip-deed-type.md](./20261203-1150-map-tooltip-deed-type.md) | `F-002` ([F-002-light-up-australia-map.md](../../tests/acceptance/F-002-light-up-australia-map.md)) | 2026-12-03 | Complete |
| [20261203-1315-admin-deed-delete-and-live-copy.md](./20261203-1315-admin-deed-delete-and-live-copy.md) | `F-005` ([F-005-admin-cms-and-uploads.md](../../tests/acceptance/F-005-admin-cms-and-uploads.md)) | 2026-12-03 | Complete |
| [20261203-1330-safety-filter-and-deed-modal.md](./20261203-1330-safety-filter-and-deed-modal.md) | `F-002` ([F-002-light-up-australia-map.md](../../tests/acceptance/F-002-light-up-australia-map.md)) | 2026-12-03 | Complete |
| [20261203-1510-site-content-cache-invalidation.md](./20261203-1510-site-content-cache-invalidation.md) | `F-004` ([F-004-firebase-snapshots-and-rollup.md](../../tests/acceptance/F-004-firebase-snapshots-and-rollup.md)) | 2026-12-03 | Complete |
| [20261203-1516-video-url-thumbnails.md](./20261203-1516-video-url-thumbnails.md) | `F-005` ([F-005-admin-cms-and-uploads.md](../../tests/acceptance/F-005-admin-cms-and-uploads.md)) | 2026-12-03 | Complete |
| [20261203-1556-socials-page.md](./20261203-1556-socials-page.md) | `F-006` ([F-006-socials-page.md](../../tests/acceptance/F-006-socials-page.md)) | 2026-12-03 | Complete |
| [20261203-1606-under-construction-banner-toggle.md](./20261203-1606-under-construction-banner-toggle.md) | `F-005` ([F-005-admin-cms-and-uploads.md](../../tests/acceptance/F-005-admin-cms-and-uploads.md)) | 2026-12-03 | Complete |
| [20261203-1627-ga4-campaign-analytics.md](./20261203-1627-ga4-campaign-analytics.md) | `F-007` ([F-007-campaign-analytics.md](../../tests/acceptance/F-007-campaign-analytics.md)) | 2026-12-03 | Complete |
| [20261203-1632-selective-firebase-deploy-ci.md](./20261203-1632-selective-firebase-deploy-ci.md) | `F-008` ([F-008-selective-firebase-deploy-ci.md](../../tests/acceptance/F-008-selective-firebase-deploy-ci.md)) | 2026-12-03 | Complete |
| [20261203-1704-social-og-badge-sharing.md](./20261203-1704-social-og-badge-sharing.md) | `F-006` ([F-006-socials-page.md](../../tests/acceptance/F-006-socials-page.md)) | 2026-12-03 | Complete |
| [20261203-2001-audit-remediation-020.md](./20261203-2001-audit-remediation-020.md) | `F-010` (acceptance at implementation start) | 2026-12-03 | Planned |
| [20261205-0928-hidden-supporter-intake.md](./20261205-0928-hidden-supporter-intake.md) | `F-011` ([F-011-hidden-supporter-intake.md](../../tests/acceptance/F-011-hidden-supporter-intake.md)) | 2026-12-05 | Complete |
| [20261205-1240-enquiry-email-notifications.md](./20261205-1240-enquiry-email-notifications.md) | `F-012` ([F-012-enquiry-email-notifications.md](../../tests/acceptance/F-012-enquiry-email-notifications.md)) | 2026-12-05 | In Progress |
| [20261208-0955-admin-enquiries-media-and-vision-pdfs.md](./20261208-0955-admin-enquiries-media-and-vision-pdfs.md) | `F-013` (Admin enquiries, media releases & vision PDFs) | 2026-12-08 | Complete |
| [20261208-1018-google-seo-sitemap-and-route-metadata.md](./20261208-1018-google-seo-sitemap-and-route-metadata.md) | `F-014` (acceptance at implementation start) | 2026-12-08 | Complete |
| [20261208-1255-media-launch-visibility-toggles.md](./20261208-1255-media-launch-visibility-toggles.md) | `F-015` (Home & Media launch visibility toggles) | 2026-12-08 | Complete |
| [20261209-1515-second-homepage-video-and-captions.md](./20261209-1515-second-homepage-video-and-captions.md) | `F-016` (Second homepage video & multiline captions) | 2026-12-09 | Complete |
| [20261209-1800-client-cache-invalidation.md](./20261209-1800-client-cache-invalidation.md) | `F-017` (Minor/major client cache invalidation & headers) | 2026-12-09 | Complete |
| [20261210-2223-reorder-home-light-up-and-statements.md](./20261210-2223-reorder-home-light-up-and-statements.md) | `F-018` (HomePage Light Up Australia & Statements reorder) | 2026-12-10 | Complete |
| [20261210-2238-third-homepage-video-and-caption.md](./20261210-2238-third-homepage-video-and-caption.md) | `F-019` (Third homepage video URL & multiline caption) | 2026-12-10 | Complete |
| [20261210-2305-dev-console-mcp-priority-enforcement.md](./20261210-2305-dev-console-mcp-priority-enforcement.md) | `F-020` (Dev Console MCP Priority #1 enforcement) | 2026-12-10 | Complete |
| [20261211-0918-facebook-page-preview-card.md](./20261211-0918-facebook-page-preview-card.md) | `F-021` (Facebook page preview thumbnail card) | 2026-12-11 | Complete |
| [20261214-1635-home-media-pairs-section.md](./20261214-1635-home-media-pairs-section.md) | `F-022` (Homepage portrait video & PDF pairs section) | 2026-12-14 | Complete |
| [20261214-1658-home-media-pairs-configurable-heading.md](./20261214-1658-home-media-pairs-configurable-heading.md) | `F-023` (Configurable Featured Video & PDF section heading) | 2026-12-14 | Complete |
| [20261217-0840-google-drive-image-slideshow.md](./20261217-0840-google-drive-image-slideshow.md) | `F-024` (Google Drive cyclic image slideshow) | 2026-12-17 | Complete |
| [20261217-0920-media-page-videos-grid.md](./20261217-0920-media-page-videos-grid.md) | `F-025` (Media Page 4x2 YouTube/Vimeo videos grid) | 2026-12-17 | Complete |
| [20261211-0059-fix-f020-gate-test-isolation.md](./20261211-0059-fix-f020-gate-test-isolation.md) | `F-020` (Fix F-020 gate unit test isolation) | 2026-12-11 | Complete |
| [20261222-1919-fix-light-up-map-snapshot-totals.md](./20261222-1919-fix-light-up-map-snapshot-totals.md) | `F-004` (Fix Light Up Australia reload drop & loader retry) | 2026-12-22 | Complete |
| [20261224-1540-fix-map-tooltip-deed-types.md](./20261224-1540-fix-map-tooltip-deed-types.md) | `F-002` / `F-004` (Fix missing deed type badges on clicked map regions) | 2026-12-24 | Complete |
| [20261229-1148-f026-good-deed-thought-bubbles.md](./20261229-1148-f026-good-deed-thought-bubbles.md) | `F-026` (Flying good deed thought bubbles section) | 2026-12-29 | Complete |
| [20261229-1155-f027-auto-version-cache-flush.md](./20261229-1155-f027-auto-version-cache-flush.md) | `F-027` (Automatic first-load cache flush & version auto-reload) | 2026-12-29 | Complete |
| [20261229-1216-f026-hand-drawn-ink-thought-bubbles.md](./20261229-1216-f026-hand-drawn-ink-thought-bubbles.md) | `F-026` (Option B hand-drawn organic ink cloud thought bubbles) | 2026-12-29 | Complete |
| [20261229-1230-f026-bubble-text-clearance-and-wave.md](./20261229-1230-f026-bubble-text-clearance-and-wave.md) | `F-026` (Thought bubble text clearance & randomized wave motion) | 2026-12-29 | Complete |
