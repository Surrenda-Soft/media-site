---
name: fix-f020-gate-test-isolation
overview: Isolate the F-020 dev-console-gate.mjs unit test in a temporary git repository so it passes deterministically on develop, main, and release PRs.
status: completed
approvedAt: 2026-12-11
branch: develop
shipped: none
version: 1.0.0
features: [F-020]
bugs: []
todos:
  - id: isolate-test
    content: Run dev-console-gate.mjs unit test in an isolated temporary git repository.
    status: completed
isProject: false
---

# Fix F-020 Dev Console Gate Test Isolation

- **Status:** Complete
- **Date:** 2026-12-11
- **Feature:** `F-020`

## User Story

As a developer merging `develop` into `main`, I want the `dev-console-gate.mjs` unit test to run inside an isolated temporary git repository rather than the live workspace checkout so that tests pass deterministically on `develop`, `main`, and release PRs.

## Acceptance Criteria

1. **20.10** Given `tests/unit/f-020-dev-console-mcp-enforcement.test.ts` runs on `develop`, `main`, or a release PR (`develop -> main`) where `origin/develop...HEAD` has no `docs/plans/` diff, when the `dev-console-gate.mjs` test executes, then it runs in an isolated temporary git repository and passes without relying on live repository branch diffs.
2. **20.11** Given a hydrated session in an isolated repository without a stamped plan, when `PreToolUse` targets `src/pages/HomePage.tsx`, then the hook returns `decision: 'deny'`; once a stamped plan `docs/plans/YYYYMMDD-HHMM-<slug>.md` is added to the temporary repository, `PreToolUse` returns `decision: 'allow'`.

## Design

- Update `runHook(payload, cwd = ROOT_DIR)` in `tests/unit/f-020-dev-console-mcp-enforcement.test.ts` to accept `cwd`.
- Create and initialize a temporary git repo in `os.tmpdir()` inside the `dev-console-gate.mjs` test, assert both the missing-plan deny path and the stamped-plan allow path, and clean up `tmpRepo` and `statePath` in `finally`.

## Verification Commands

- `npm test`
- `npm run test:integ`
- `npm run lint`
- `npm run build`
