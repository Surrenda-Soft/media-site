# Staging & Local Emulator Runbook — Good Deed Day

This repository supports a **3-tier test environment pyramid** so destructive `/admin` E2E tests never touch production (`good-deed-day-au`).

## Tier 1: Playwright Firebase Simulator (Fastest, CI Default)
- **How it works:** `tests/uat/helpers/firebaseSimulator.ts` intercepts Firebase Auth, Storage (`cms/logos`, `cms/photos`, `cms/resources`), Firestore REST (`publicSnapshots/*`, `goodDeeds`, `contactEnquiries`, `:runQuery`), and thumbnail URLs in-process.
- **Run:**
  ```bash
  npm run test:uat
  ```

## Tier 2: Firebase Local Emulator Suite (Real Rules & Functions)
- **Configured in:** `firebase.json` (`auth: 9099`, `firestore: 8080`, `storage: 9199`, `functions: 5001`, `ui: 4000`).
- **Start Emulators:**
  ```bash
  npm run emulators:start
  ```
- **Run App Against Emulators:** Set the optional emulator host variables in `.env.local` (see `.env.example`):
  ```env
  VITE_FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
  VITE_FIREBASE_FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
  VITE_FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199
  ```
  Then start `npm run dev`. Leave all three unset in production/staging builds.

## Tier 3: Isolated Staging Firebase Project (`good-deed-day-au-staging`)
> **Important:** Never run destructive `/admin` UAT against a Hosting preview channel connected to production Firestore/Storage. Always use an isolated staging project.

1. **Provision the staging GCP/Firebase project** (one-time):
   ```powershell
   .\scripts\bootstrap-gcp-project.ps1 `
     -ProjectId good-deed-day-au-staging `
     -DisplayName "Good Deed Day Staging" `
     -AdminEmail admin@surrendasoft.com `
     -AdminPassword "<strong-staging-password>" `
     -KeyPath service-account-staging.json `
     -FirebaseConfig firebase.staging.json
   ```
   > Uses `firebase.staging.json`, which adds `X-Robots-Tag: noindex, nofollow` to all Hosting routes.

2. **Seed Staging QA data** (optional, prod-safe — `seed-staging-data.mjs` aborts if pointed at `good-deed-day-au`):
   ```powershell
   $env:GOOGLE_APPLICATION_CREDENTIALS = "service-account-staging.json"
   node scripts/seed-staging-data.mjs
   ```

3. **Configure GitHub Actions (`develop` → Staging CI):**
   - **Repository Secret:** `FIREBASE_STAGING_SERVICE_ACCOUNT_JSON` (contents of `service-account-staging.json`).
   - **Repository Variables:** `STAGING_VITE_FIREBASE_API_KEY`, `STAGING_VITE_FIREBASE_AUTH_DOMAIN`, `STAGING_VITE_FIREBASE_PROJECT_ID` (`good-deed-day-au-staging`), `STAGING_VITE_FIREBASE_STORAGE_BUCKET`, `STAGING_VITE_FIREBASE_MESSAGING_SENDER_ID`, `STAGING_VITE_FIREBASE_APP_ID`.
   - Pushing to `develop` automatically deploys changed targets to `good-deed-day-au-staging`; pushing to `main` deploys to `good-deed-day-au`.

4. **Manual Local Deploy to Staging:**
   ```bash
   firebase use staging
   npm run build
   firebase deploy --config firebase.staging.json
   firebase use default
   ```

5. **Run Playwright against Staging:**
   ```bash
   PLAYWRIGHT_BASE_URL=https://good-deed-day-au-staging.web.app npx playwright test
   ```
