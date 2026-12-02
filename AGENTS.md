# Agent instructions

This repository is managed with **SurrendaSoft Dev Console**.

## Project context
- Read `docs/Architecture.md`, `docs/RELEASES.md`, and any custom rules in `.dev-console/project-rules.md` or `.dev-console/rules/` (when present).
- Keep plans under `docs/plans/`, bug reports under `bugs/`, and acceptance specs under `tests/acceptance/`.

## Workflow rules & validators
- Before planning, writing specs, testing, fixing bugs, migrating databases, releasing, or deploying, call the **dev-console** MCP tools (`get_task_rules`, `validate_artifact`, `scaffold_artifact`, `get_checklist`) to retrieve the active rules for this project.
- If the MCP server is unavailable, follow the existing conventions in this repository and use Dev Console's **Copy prompt** workflow.
