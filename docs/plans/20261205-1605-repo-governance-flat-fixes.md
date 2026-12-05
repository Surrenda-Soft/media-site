# Plan: Repo-Native Governance & Maintainability Flat Fixes

- **Status:** Complete
- **Date:** 2026-12-05
- **Scope:** Repo-native enforcement when `dev-console` MCP rules/validators are unavailable

## User Story

As a maintainer of Good Deed Day, I want self-contained local phase checklists, automated repo hygiene and Firebase rules contract tests, plan/spec validation, and a PR checklist template enforced in CI, so that code quality, security, and traceability stay intact even when MCP rules are offline.

## Acceptance Criteria

- **G-1:** `.dev-console/project-rules.md` includes explicit checklists for Planning, Testing, Bug RCA, Security Rules, and Branching/Release.
- **G-2:** `tests/integ/f-000-repo-hygiene.test.ts` fails if any credentials/private keys are tracked in git, loose tests exist outside `tests/{unit,integ,uat}/`, staging `noindex` or prod-guard is missing, or `package.json` drifts from `docs/RELEASES.md`.
- **G-3:** `tests/acceptance/F-005-admin-cms-and-uploads.md` includes ACs `5.6` and `5.7` linked to the 6-tab UAT specs and Wave 2 unit tests, and `tests/integ/f-000-feature-contract.test.ts` validates `docs/plans/YYYYMMDD-HHMM-*.md` filenames and headings.
- **G-4:** `tests/integ/f-000-firebase-rules.test.ts` validates `firestore.rules` and `storage.rules` security invariants, and `package.json` exposes `test:rules:emulator`.
- **G-5:** `.github/pull_request_template.md` enforces the pre-merge verification and staging checklist.

## Verification

- `npm test`
- `npm run test:integ`
- `npm run lint`
- `npm run test:uat`
- `npm run build`
