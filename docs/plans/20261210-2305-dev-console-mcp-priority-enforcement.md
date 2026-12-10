---
name: dev-console-mcp-priority-enforcement
overview: Elevate the dev-console MCP rules engine to Priority #1 via Antigravity lifecycle hooks, highest-precedence always_on workspace rule with inlined core tool signatures, and a CI plan gate.
status: completed
approvedAt: "2026-12-10T23:05:00+11:00"
branch: feat/f020-dev-console-mcp-priority-enforcement
shipped: none
version: none
features:
  - F-020
bugs: []
todos:
  - id: hooks-gate
    content: Add .agents/hooks.json and .agents/hooks/dev-console-gate.mjs
    status: completed
  - id: always-on-rule
    content: Add .agents/rules/00-dev-console-mcp-first.md and update AGENTS.md and GEMINI.md
    status: completed
  - id: ci-plan-gate
    content: Add scripts/check-plan-gate.mjs and wire into .github/workflows/deploy.yml
    status: completed
  - id: unit-tests-verify
    content: Add unit tests in tests/unit/f-020-dev-console-mcp-enforcement.test.ts and run full verification
    status: completed
isProject: false
---

# Feature Plan: Dev Console MCP Priority #1 Enforcement (F-020)

- **Status:** Complete
- **Date:** 2026-12-10
- **Feature:** `F-020`

## User Story

As a project maintainer using SurrendaSoft Dev Console with Antigravity, I want the `dev-console` MCP rules engine enforced as Priority #1 through both mechanical lifecycle/CI gates and highest-precedence workspace rules, so that even small edits cannot bypass `get_task_rules` or durable `docs/plans/` artifacts.

## Acceptance Criteria

- **20.1 (Lifecycle Hooks Gate):** `.agents/hooks.json` and `.agents/hooks/dev-console-gate.mjs` track `dev-console` MCP hydration per `conversationId` on `PostToolUse` (`call_mcp_tool`), inject a one-time `PreInvocation` reminder if `get_task_rules` has not been called, and `PreToolUse` (`edit_file|write_file`) denies edits to `src/`, `functions/`, or `scripts/` unless `get_task_rules` was called and a stamped plan `docs/plans/YYYYMMDD-HHMM-<slug>.md` exists in working tree or branch diff.
- **20.2 (Highest-Precedence `always_on` Workspace Rule):** `.agents/rules/00-dev-console-mcp-first.md` (`trigger: always_on`) declares `dev-console` MCP rules as Priority #1 regardless of change size, distinguishes ephemeral `exit_plan_mode` hand-off text from durable `docs/plans/` files, and is referenced by `AGENTS.md` and `GEMINI.md`.
- **20.3 (Zero-Friction Core Tool Signatures):** `.agents/rules/00-dev-console-mcp-first.md` inlines the exact verified parameter schemas for the 6 core gatekeeper tools (`get_dev_console_status`, `get_task_rules`, `rag_get_task_context`, `scaffold_artifact`, `validate_artifact`, `get_checklist`), eliminating extra schema-lookup turns (since Antigravity's `mcp_config.json` does not support an `eagerTools` key).
- **20.4 (CI Safety Net):** `scripts/check-plan-gate.mjs` and `.github/workflows/deploy.yml` fail non-`main` PRs that modify `src/`, `functions/`, or `scripts/` without a stamped `docs/plans/YYYYMMDD-HHMM-<slug>.md` file in the PR diff.
- **20.5 (Unit & Integration Verification):** Unit tests in `tests/unit/f-020-dev-console-mcp-enforcement.test.ts` verify `evaluatePlanGate`, `dev-console-gate.mjs` stdin/stdout hook decisions, `.agents/hooks.json`, and `.agents/rules/00-dev-console-mcp-first.md`; `npm test`, `npm run test:integ`, `npm run lint`, and `npx tsc -b` pass.

## Contract

- Hook script: `.agents/hooks/dev-console-gate.mjs` exports `handleHookEvent(payload, deps)` and reads/writes JSON via stdin/stdout when executed as CLI.
- CI gate script: `scripts/check-plan-gate.mjs` exports `evaluatePlanGate(changedFiles)` and supports `--stdin` returning exit code `0` on pass, `1` on fail.
- Plan artifact pattern: `^docs/plans/\d{8}-\d{4}-[a-z0-9-]+\.md$`
- Gated source directories: `^(src|functions|scripts)/`

## Verification Commands

- `node --check .agents/hooks/dev-console-gate.mjs; node --check scripts/check-plan-gate.mjs`
- `npm test`
- `npm run test:integ`
- `npm run lint`
- `npx tsc -b`
