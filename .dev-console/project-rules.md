---
# Customer-owned project rules. Dev Console never overwrites this file.
global: true
---
# Project rules

- **Always create a plan file first:** Before implementing any new feature, backend/infrastructure change, or multi-file UI change, stamp a plan under `docs/plans/YYYYMMDD-HHMM-<slug>.md` with a Connextra user story, numbered acceptance criteria, data/API contracts, and verification commands, and mark its status complete once verified.
- **Always write & run tests before shipping:** Add or update unit tests under `tests/*.test.ts` for all behavioral changes, and verify `npm test`, `npm run lint`, and `npm run build` pass with 0 errors before deploying or pushing.
- **Keep credentials and local caches untracked:** Never commit `service-account*.json`, `.env.local`, or `.firebase/`, and never print secret values or API keys to stdout.
