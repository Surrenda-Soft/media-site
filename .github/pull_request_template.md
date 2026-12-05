## Summary
- <!-- Describe the change and user/business impact -->

## Traceability
- **Acceptance Spec:** `tests/acceptance/F-NNN-...md`
- **Plan:** `docs/plans/YYYYMMDD-HHMM-...md`

## Verification
- [ ] `npm test` (unit tests pass)
- [ ] `npm run test:integ` (feature contract, repo hygiene & rules contract pass)
- [ ] `npm run lint` (0 ESLint errors)
- [ ] `npm run test:uat` (Playwright UAT passes)
- [ ] `npm run build` (`tsc -b && vite build` succeeds)

## Staging & Security Checklist
- [ ] Verified on `https://good-deed-day-au-staging.web.app` (for `develop` → `main` releases)
- [ ] No credentials, `.env*.local`, or `service-account*.json` files staged
- [ ] If releasing: `package.json` version matches `**App version:**` in `docs/RELEASES.md`
- [ ] If `firestore.rules` or `storage.rules` changed: verified with `npm run test:rules:emulator`
