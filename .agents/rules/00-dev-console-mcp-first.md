---
trigger: always_on
description: Priority #1 rule enforcing SurrendaSoft Dev Console MCP rules, durable docs/plans artifacts, and zero-friction gatekeeper tool signatures on every task regardless of size.
---

# Dev Console MCP Rules Engine — Priority #1

The `dev-console` MCP rules engine is **Priority #1** in this workspace. It overrides plan-mode shortcuts and "small tweak" heuristics: **never skip it, no matter how small the change or UI tweak**.

## Mandatory Sequence (Before `exit_plan_mode` or Any Code Edit)

1. **Hydrate & Query Rules/Memory:**
   - Call `get_dev_console_status`
   - Call `rag_get_task_context`
   - Call `get_task_rules` (with valid `phase` and `stack: "node"`)
2. **Stamp & Validate Durable Plan:**
   - Never conflate ephemeral `exit_plan_mode` hand-off text with a durable repository plan file.
   - Create `docs/plans/YYYYMMDD-HHMM-<slug>.md` (via `scaffold_artifact` or matching template), validate it with `validate_artifact` (`ok: true`), and add it to `docs/plans/README.md`.
3. **Complete & Capture Knowledge:**
   - Before marking a phase or task complete, call `get_checklist` for the phase and stack.
   - Store verified lessons, contracts, or handovers via `rag_store_knowledge` / `rag_store_handover`.

## Mechanical Enforcement

- `.agents/hooks.json` + `.agents/hooks/dev-console-gate.mjs` block `edit_file` / `write_file` on `src/`, `functions/`, and `scripts/` until `get_task_rules` has been called and a stamped plan exists under `docs/plans/`.
- CI (`scripts/check-plan-gate.mjs`) fails PRs targeting `develop` that modify `src/`, `functions/`, or `scripts/` without a stamped `docs/plans/YYYYMMDD-HHMM-<slug>.md` file.

## Zero-Friction Core MCP Tool Signatures (`ServerName: "dev-console"`)

Use these exact parameter schemas directly with `call_mcp_tool` to avoid extra schema-read turns:

- `get_dev_console_status`: `{ "cwd"?: string }`
- `get_task_rules`: `{ "phase": "planning"|"testing"|"bugs"|"release"|"deploy"|"handoff"|"migrations", "stack": "node"|"python"|"dotnet", "cwd"?: string }`
- `rag_get_task_context`: `{ "query"?: string, "category"?: "defect_resolution"|"architecture"|"governance"|"testing"|"devops"|"contract"|"general", "kind"?: "knowledge"|"handover", "limit"?: number, "cwd"?: string }`
- `scaffold_artifact`: `{ "kind": "plan"|"acceptance"|"bug"|"release", "slug": string, "featureId"?: string, "write"?: boolean, "cwd"?: string }`
- `validate_artifact`: `{ "kind": "plan"|"acceptance"|"bug"|"release", "relPath"?: string, "content"?: string, "cwd"?: string }`
- `get_checklist`: `{ "phase": "planning"|"testing"|"bugs"|"release"|"deploy"|"handoff"|"migrations", "stack": "node"|"python"|"dotnet", "cwd"?: string }`
