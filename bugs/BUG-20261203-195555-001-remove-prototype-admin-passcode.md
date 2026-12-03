# BUG-20261203-195555-001 — remove prototype admin passcode

| Field | Value |
| --- | --- |
| Status | fixed |
| Id | BUG-20261203-195555-001 |
| Filed | 20261203-195555 |
| Area | Auth / Admin |
| Related | F-005, project audit |

## Summary

Prototype admin shared a hardcoded client-side passcode (`gooddeed2026`) that was shown on the Admin sign-in screen whenever Firebase env vars were unset. That path is no longer needed and was a production security risk.

## Symptoms

- Anyone who knew or saw the demo passcode could open full local Admin CMS without Firebase Auth.
- Passcode was exported from `adminAuth.ts` and rendered in `AdminPage.tsx`.

## Root cause analysis

Early prototype mode intentionally bypassed Firebase so the CMS could be exercised offline. The shared secret lived in the client bundle and UI helper text, so it was never a real credential boundary—only a convenience gate.

## Fix

- Removed `PROTOTYPE_ADMIN_PASSCODE` and the prototype sign-in fallback.
- Admin sign-in now requires Firebase Authentication (`VITE_FIREBASE_*`).
- Legacy `mode: 'prototype'` sessions are cleared on read.
- Admin UI no longer shows a demo passcode; it prompts for Firebase env when unset.

## Prevention / lesson

Do not ship shared client-side admin secrets, even for “prototype only.” Prefer env-gated Firebase Auth from the start, or a build-time flag that never reaches production artifacts.

## Verification

- `tests/unit/f-005-admin-auth.test.ts` — rejects passcode fallback; clears legacy prototype sessions
- `npm test`
