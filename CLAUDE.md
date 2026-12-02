# Claude Code instructions

@AGENTS.md

This project is managed with SurrendaSoft Dev Console.

- At the start of a task, call the `dev-console` MCP tool `get_dev_console_status` to see which rules and project memory this project's subscription includes.
- Before planning, writing specs, testing, fixing bugs, migrating databases, releasing, deploying, or handing off, call `get_task_rules` for the phase and stack and follow the rules it returns. Call `get_checklist` before marking a phase complete.
- Use `scaffold_artifact` to create plans, acceptance specs, bug reports, and release notes, and `validate_artifact` to check them before committing.
- When project memory is available, call `rag_get_task_context` at the start of a task and store verified findings at the end.
- Also follow `AGENTS.md` and `.dev-console/project-rules.md` in this repository.
