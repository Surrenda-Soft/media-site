# Plan: Selective Firebase CI/CD Deployment (`.github/workflows/deploy.yml`)

- **Status:** Complete
- **Date:** 2026-12-03
- **Feature:** `F-008` (`tests/acceptance/F-008-selective-firebase-deploy-ci.md`)

## User Story

As a project maintainer, I want a GitHub Actions workflow that runs all unit tests, Playwright UAT, lint, and build checks and selectively deploys only the changed Firebase targets (`firestore:rules`, `firestore:indexes`, `storage`, `functions`, `hosting`) on `main`, so that every production change is verified and fast to ship.

## Acceptance Criteria

- **8.1:** Given changed file paths, when `detectDeployTargets` runs, then it maps frontend/config files to `hosting`, `functions/` to `functions`, `firestore.rules` to `firestore:rules`, `firestore.indexes.json` to `firestore:indexes`, and `storage.rules` to `storage` in backend-before-frontend order.
- **8.2:** Given changes limited to `docs/**` or `tests/**`, when `detectDeployTargets` runs, then it returns `[]` so CI skips unnecessary Firebase deployments.
- **8.3:** Given `.github/workflows/deploy.yml`, when triggered on `push`/`pull_request` to `main` or `workflow_dispatch`, then `verify` runs syntax checks, `npm test`, `npm run lint`, Playwright `npm run test:uat`, and `npm run build`, and `deploy` runs `firebase-tools deploy --only <targets>` only after `verify` passes on `main` or `workflow_dispatch`.

## Contract

- `scripts/detect-deploy-targets.mjs`: `detectDeployTargets(paths)` mapping changed paths to ordered Firebase targets (`firestore:rules`, `firestore:indexes`, `storage`, `functions`, `hosting`) and returning `[]` for `docs/**` or `tests/**`
- `.github/workflows/deploy.yml`: `verify` and selective `deploy` jobs
- `tests/unit/f-008-deploy-targets.test.ts`: Unit tests for target detection

## Verification Commands

- `node --check scripts/detect-deploy-targets.mjs` — passed
- `npm test` — 41/41 passed
- `npm run test:integ` — 3/3 passed
- `npm run test:uat` — 2/2 passed (18.0s)
- `npm run lint` — passed
- `npm run build` — passed
