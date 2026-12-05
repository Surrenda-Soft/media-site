**App version:** 0.2.0  
**Label:** Good Deed Day

See [VERSIONING.md](./VERSIONING.md) for `XX.MM.PP`. Chronological notes below. Major drop plans: [drops/](./drops/).

Update this file whenever a version ships. Bump `package.json` (or language equivalent) to match **App version**.

### 0.2.0 notes

- Added the **Founding Members** section to the landing page featuring the Christian Alliance Council and Rabbinical Association of Australasia logos.
- Added the **Statement of Support** button under the Rabbinical Association of Australasia logo opening the PDF statement in a new browser tab.

### 0.1.2 notes

- Display software version (`Version: x.y.z`) right-justified under "Powered by SurrendaSoft" in the footer.
- Move manual `Send Test SMTP Email` job into its own `workflow_dispatch`-only `.github/workflows/test-email.yml` workflow.

### 0.1.1 notes

- Added `npm run ci:watch` for CI workflow monitoring.
- Fixed `rollup-map.yml` secrets condition and gracefully skipped unconfigured staging deploys on `develop`.

### 0.0.0 notes

- Initial scaffold.
