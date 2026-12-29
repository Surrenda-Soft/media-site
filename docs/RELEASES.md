**App version:** 1.1.0  
**Label:** Good Deed Day

See [VERSIONING.md](./VERSIONING.md) for `XX.MM.PP`. Chronological notes below. Major drop plans: [drops/](./drops/).

Update this file whenever a version ships. Bump `package.json` (or language equivalent) to match **App version**.

### 1.1.0 notes

- Added the Flying Good Deed Thought Bubbles section (`F-026`) directly below Recent Good Deeds on the Home page and Light Up Australia page featuring all 40 curated deeds, a screenshot-inspired spotlight quote card with circular chevron controls, 2-lane calm drifting thought bubbles with 3-dot puff tails, hover/focus pause, click-to-spotlight, and `prefers-reduced-motion` support.
- Added automatic first-load website cache flushing (`F-027`): top-level `**` `Cache-Control: no-cache, no-store, must-revalidate` rule in `firebase.json` and `firebase.staging.json` so extensionless HTML routes (`/`, `/light-up-australia/`, `/version.json`) always revalidate immediately (while keeping `/assets/**` immutable), build-time `dist/version.json` manifest, full-version snapshot cache flush, and loop-safe auto-reload on app boot and tab visibility change.

### 1.0.5 notes

- Persisted per-locality deed category counts (`categoriesByLocality`) in `publicSnapshots/map-{year}` across Cloud Functions, incremental/rebuild rollup, and local mode so clicking any lit-up region on the Light Up Australia map displays its deed type badge(s) even beyond the 25-item `recentDeeds` cap (`#65`).

### 1.0.4 notes

- Preserved authoritative Firestore map snapshot totals (`totalDeeds`, `communitiesIlluminated`, `statesParticipating`, `stateBreakdown`) in `mapSnapshotToDashboard()` on reload before `/data/au-locations.json` finishes loading, and added bounded retry to `loadFullAustralianLocations()` (`#62`).

### 1.0.3 notes

- Added configurable 4x2 YouTube/Vimeo videos grid above the photo slideshow on the Media Centre page (`F-025`).

### 1.0.2 notes

- Added configurable `0`–`3` horizontal portrait video and PDF document pairs section on the landing page between Founding Members and The Good Deed Day Story, with automatic hiding when empty and dynamic alternating section backgrounds (`F-022`).

### 1.0.1 notes

- Added clickable browser-framed Facebook page preview thumbnail (`https://www.facebook.com/gooddeedday26/`) above OneMitzvah on the Home page and above the tips section on the Socials page (`F-021`).

### 1.0.0 notes

- Good Deed Day Australia `1.0.0` major launch release (triggers automatic client snapshot cache flush on major version bump).
- Resized mixed homepage story videos (`-25%` portrait, `+25%` landscape, center-aligned), added optional third homepage video with caption, and reordered homepage Light Up Australia & statements sections.

### 0.4.4 notes

- Added optional second homepage video with responsive side-by-side layout and optional multiline captions for homepage headline videos.
- Moved One Mitzvah section to the bottom side-by-side with the YouTube Shorts video and busted the 7-day cache on `onemitzvah-live-preview.png`.
- Added client snapshot cache invalidation on minor/major version change and revalidated hosting assets.

### 0.4.3 notes

- Display `Last Published` build timestamp (Australia/Sydney time) beneath the version label in the footer (`#32`).

### 0.4.2 notes

- Auto-detected YouTube Shorts (`/shorts/<id>`) in `HomePage` Section 03 ("The Good Deed Day Story") to render a centered `9:16` portrait frame (`max-width: 380px`) without black sidebars, while keeping `16:9` for landscape YouTube/Vimeo links.
- Appended `?rel=0` to `youtube-nocookie.com/embed/` URLs in `toEmbedVideoUrl()` so paused and end-screen suggestions stay scoped to the Good Deed Day channel.

### 0.4.1 notes

- Added independent Admin publish checkboxes (`showHomeMediaLaunch` and `showMediaPageLaunch`) under **Launch & Section Visibility** to control publishing of the National Media Launch sections on the Home page and Media Centre page.

### 0.4.0 notes

- Added Google SEO & crawlability suite (`F-014`): `public/sitemap.xml`, `Sitemap:` in `public/robots.txt`, and `X-Robots-Tag: noindex, nofollow, noarchive` for `/admin{,/**}` plus `/documents/**` cache headers in `firebase.json`.
- Added per-route `<title>`, `<meta description>`, `robots`, `<link rel="canonical">`, Open Graph, and Twitter/X metadata (`src/services/seo.ts`, wired in `src/App.tsx`), plus JSON-LD structured data (`Organization`, `WebSite`, `Event`) and hero preload in `index.html`.
- Added build-time static route metadata HTML generation (`scripts/generate-route-meta.mjs`) in `npm run build` for all 8 non-root public routes.

### 0.3.1 notes

- Added repo-native governance checklists (`.dev-console/project-rules.md`), repo hygiene & secret-guard integration tests (`tests/integ/f-000-repo-hygiene.test.ts`), Firebase rules contract tests (`tests/integ/f-000-firebase-rules.test.ts`), plan file validation (`tests/integ/f-000-feature-contract.test.ts`), and `.github/pull_request_template.md`.
- Updated `.github/workflows/rollup-map.yml` to manual-only (`workflow_dispatch`) with `--rebuild`, stopping 15-minute scheduled runs and preventing double-counting alongside Blaze Cloud Functions.

### 0.3.0 notes

- Updated the footer to a 3-column layout with the transparent white Christian Alliance Council logo and centered initiation attribution on the left, Campaign & Governance links in the middle, and the Good Deed Day logo & tagline on the right.
- Increased the Founding Members logo display size by 10% on the landing page.

### 0.2.0 notes

- Added the **Founding Members** section to the landing page featuring the Christian Alliance Council and Rabbinical Association of Australasia logos.
- Added the **Statement of Support** button under the Rabbinical Association of Australasia logo opening the PDF statement in a new browser tab.

### 0.1.2 notes

- Display software version (`Version: x.y.z`) right-justified under "Powered by SurrendaSoft" in the footer.
- Move manual `Send Test SMTP Email` job into its own `workflow_dispatch`-only `.github/workflows/test-email.yml` workflow.

### 0.1.1 notes

- Added `npm run ci:watch` for CI workflow monitoring.
- Fixed `rollup-map.yml` secrets condition and gracefully skipped unconfigured staging deploys on `develop`.

### 0.0.0 notes

- Initial scaffold.
