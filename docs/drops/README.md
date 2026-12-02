# Drop plans

Drop plans describe a **version line** or **major** delivery slice. Release patch notes stay in [`docs/RELEASES.md`](../RELEASES.md). Versioning rules: [`docs/VERSIONING.md`](../VERSIONING.md).

| Kind | Filename | Notes |
|------|----------|--------|
| Forward major | `docs/drops/X.0.md` (e.g. `1.0.md`) | Plan for the next major |
| Version line (optional) | `docs/drops/0.N.md` | Notes for a pre-1.0 version line, e.g. `0.7.x` |
| This index | `docs/drops/README.md` | Fill-missing on create/open; individual drop files are project-owned |

**Numbering:** product versions use `XX.MM.PP` ([VERSIONING.md](../VERSIONING.md)). Do not invent parallel “phase” numbers for new work.

Do not overwrite project-owned `docs/drops/*.md` plans on sync (except filling this README when missing).
