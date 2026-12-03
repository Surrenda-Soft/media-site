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
   - Create `good-deed-day-au-staging` in Firebase Console (or run `scripts/bootstrap-gcp-project.ps1`).
   - Run `scripts/setup-firebase-backend.mjs` with the staging service account to enable Auth, create the admin user with `{ admin: true }` custom claims, and initialize Firestore/Storage:
     ```bash
     node scripts/setup-firebase-backend.mjs --admin-email admin@gooddeedday.org.au --admin-password "<strong-password>"
     ```
2. **Configure local build env:** Copy `.env.staging.example` to `.env.staging.local` and fill in the staging Web App config values.
3. **Deploy to Staging:**
   ```bash
   firebase use staging
   npm run build
   firebase deploy --only firestore:rules,firestore:indexes,storage,functions,hosting
   firebase use default
   ```
4. **Run Playwright against Staging:**
   ```bash
   PLAYWRIGHT_BASE_URL=https://good-deed-day-au-staging.web.app npx playwright test
   ```
