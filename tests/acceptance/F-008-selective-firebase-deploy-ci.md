---
{
  "id": "F-008",
  "title": "Selective Firebase CI/CD Deployment",
  "status": "ready",
  "userStory": "As a project maintainer, I want a GitHub Actions workflow that runs all unit tests, Playwright UAT, lint, and build checks and selectively deploys only the changed Firebase targets on main, so that production updates are safe and fast.",
  "criteria": [
    {
      "id": "8.1",
      "text": "Given changed file paths across frontend, Cloud Functions, Firestore rules/indexes, or Storage rules, when detectDeployTargets runs, then it returns only matching Firebase targets in safe backend-first order.",
      "tests": [
        "tests/unit/f-008-deploy-targets.test.ts",
        "tests/integ/f-004-snapshot-and-functions.test.ts"
      ]
    },
    {
      "id": "8.2",
      "text": "Given changes limited to docs or tests, when detectDeployTargets runs, then it returns an empty target list so Firebase deploy is skipped.",
      "tests": [
        "tests/unit/f-008-deploy-targets.test.ts",
        "tests/integ/f-004-snapshot-and-functions.test.ts"
      ]
    },
    {
      "id": "8.3",
      "text": "Given .github/workflows/deploy.yml, when inspected, then verify runs unit tests, Playwright UAT, lint, and build before deploy selectively pushes changed targets using scripts/detect-deploy-targets.mjs.",
      "tests": [
        "tests/unit/f-008-deploy-targets.test.ts",
        "tests/integ/f-004-snapshot-and-functions.test.ts",
        "tests/integ/f-000-feature-contract.test.ts"
      ]
    }
  ]
}
---

# F-008 — Selective Firebase CI/CD Deployment

**User story:** As a project maintainer, I want a GitHub Actions workflow that runs all unit tests, Playwright UAT, lint, and build checks and selectively deploys only the changed Firebase targets on main, so that production updates are safe and fast.

This file is the UAT specification. Linked unit / integ / UAT files prove the ACs.

### 8.1
- **Given** changed file paths across frontend, Cloud Functions, Firestore rules/indexes, or Storage rules
- **When** `detectDeployTargets` runs
- **Then** it returns only matching Firebase targets in safe backend-first order

### 8.2
- **Given** changes limited to docs or tests
- **When** `detectDeployTargets` runs
- **Then** it returns an empty target list so Firebase deploy is skipped

### 8.3
- **Given** `.github/workflows/deploy.yml`
- **When** inspected
- **Then** `verify` runs unit tests, Playwright UAT, lint, and build before `deploy` selectively pushes changed targets using `scripts/detect-deploy-targets.mjs`
