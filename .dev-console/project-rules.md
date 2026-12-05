---
# Customer-owned project rules. Dev Console never overwrites this file.
global: true
---
# Project rules

- **Always follow the Feature File Contract:** Promote every feature/slice into `tests/acceptance/F-NNN-slug.md` starting with `---` + valid JSON (`id`, `title`, `status`, Connextra `userStory`, numbered `criteria[]` with Given/When/Then `text` and `tests[]`) + `---`, and place all test proofs under `tests/unit/`, `tests/integ/`, or `tests/uat/` (never loose `tests/*.test.ts`).
- **Always create a plan file first:** Before implementing any new feature, backend/infrastructure change, or multi-file UI change, stamp a plan under `docs/plans/YYYYMMDD-HHMM-<slug>.md` with a Connextra user story, numbered acceptance criteria, data/API contracts, and verification commands, and mark its status complete once verified.
- **Always write & run tests before shipping:** Add or update unit/integ/UAT tests for all behavioral changes, and verify `npm test`, `npm run lint`, and `npm run build` pass with 0 errors before deploying or pushing.
- **Keep credentials and local caches untracked:** Never commit `service-account*.json`, `.env.local`, or `.firebase/`, and never print secret values or API keys to stdout.

## Phase Checklists (Self-Contained Fallback)

### 1. Planning Checklist
- Stamp `docs/plans/YYYYMMDD-HHMM-<slug>.md` with a Connextra user story, numbered ACs, API/schema contract, and verification commands.
- Create or update `tests/acceptance/F-NNN-<slug>.md` and ensure `npm run test:integ` passes `f-000-feature-contract.test.ts`.

### 2. Testing Checklist
- Place unit tests in `tests/unit/`, integration/contract tests in `tests/integ/`, and Playwright E2E specs in `tests/uat/`.
- Run `npm test`, `npm run test:integ`, `npm run lint`, `npm run test:uat`, and `npm run build` after final edits.

### 3. Bug RCA Checklist
- For any P0/P1 defect, document root cause, reproduction steps, and the regression test path under `bugs/` before closing.
- Add a deterministic unit, integration, or Playwright regression test proving the fix.

### 4. Firebase Security Rules Checklist (`firestore.rules`, `storage.rules`)
- Preserve default-deny (`allow read, write: if false`) at the bottom of both files.
- Keep `goodDeeds`, `contactEnquiries`, and `campaignSettings/*` (including `admin-drafts`) restricted to `isAdminOrEditor()` for reads/updates/deletes.
- Never allow public `list` on `publicSnapshots` or writes to `systemMeta`.
- Run `npm run test:integ` (`f-000-firebase-rules.test.ts`) and `npm run test:rules:emulator` whenever rules change.

### 5. Branching, Staging & Release Checklist
- Flow: `feature/*` → `develop` (auto-deploys to `good-deed-day-au-staging` with `X-Robots-Tag: noindex, nofollow`) → `main` (prod `good-deed-day-au`).
- Keep `package.json` `version` in exact parity with `**App version:** X.Y.Z` in `docs/RELEASES.md`, and add release notes before merging `develop` → `main`.
