# Agent instructions

This repository is managed with **SurrendaSoft Dev Console**.

## Project context
- Read `docs/Architecture.md`, `docs/RELEASES.md`, and any custom rules in `.dev-console/project-rules.md` or `.dev-console/rules/` (when present).
- Keep plans under `docs/plans/`, bug reports under `bugs/`, and acceptance specs under `tests/acceptance/`.

## Workflow rules & validators (Priority #1 — No Matter How Small the Change)
- Follow `.agents/rules/00-dev-console-mcp-first.md` (`always_on`) and `.agents/hooks.json` as Priority #1 on every task, regardless of change size.
- At the start of a task, call the **dev-console** MCP tool `get_dev_console_status`. It reports which rules and project memory your Dev Console subscription includes for this project.
- Before planning, writing specs, testing, fixing bugs, migrating databases, releasing, deploying, or handing off, call `get_task_rules` for the phase and stack and follow the rules it returns. Use `scaffold_artifact` and `validate_artifact` for plans, specs, bug reports and release notes, and `get_checklist` before marking a phase done.
- When project memory is available, call `rag_get_task_context` at the start of a task and store verified findings at the end.
- If the MCP server is unavailable, follow the existing conventions in this repository and use Dev Console's **Copy prompt** workflow.
