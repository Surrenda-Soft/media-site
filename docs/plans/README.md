# Feature plans

Store durable planning notes for product slices here as markdown files.

| Convention | Example |
|------------|---------|
| Filename | `docs/plans/YYYYMMDD-HHMM-<kebab-slug>.md` |
| Contents | **Complete** plan MD (user story + numbered ACs + design); status; out of scope |
| Rules | [docs/FEATURE-PLANNING.md](../FEATURE-PLANNING.md) |

**All future plans** use the stamped filename above. Write the complete plan when execution begins — Cursor `.cursor/plans/` alone is not enough. Pre-existing unstamped files may remain.

When a slice ships, promote the story and ACs into `tests/acceptance/F-NNN-*.md` per [FEATURE-FILE-CONTRACT.md](../FEATURE-FILE-CONTRACT.md). Do not delete useful plan history after shipping — mark **Status: shipped** instead.
