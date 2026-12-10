import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const CODE_FILE_RE = /^(src|functions|scripts)\//;
const STAMPED_PLAN_RE = /^docs\/plans\/\d{8}-\d{4}-[a-z0-9-]+\.md$/;

/**
 * Evaluate whether changed PR files satisfy the Dev Console durable plan gate.
 * Any change under src/, functions/, or scripts/ requires at least one stamped
 * plan file under docs/plans/YYYYMMDD-HHMM-<slug>.md in the same diff.
 *
 * @param {string[]} changedFiles
 * @returns {{ ok: boolean, reason: string, codeFiles: string[], planFiles: string[] }}
 */
export function evaluatePlanGate(changedFiles) {
  const normalized = (changedFiles || [])
    .map((file) => String(file).trim().replace(/\\/g, '/').replace(/^\.\//, ''))
    .filter(Boolean);

  const codeFiles = normalized.filter((file) => CODE_FILE_RE.test(file));
  const planFiles = normalized.filter((file) => STAMPED_PLAN_RE.test(file));

  if (codeFiles.length === 0) {
    return {
      ok: true,
      reason: 'No code files under src/, functions/, or scripts/ were modified.',
      codeFiles,
      planFiles,
    };
  }

  if (planFiles.length > 0) {
    return {
      ok: true,
      reason: `Found ${planFiles.length} stamped plan file(s) for ${codeFiles.length} changed code file(s).`,
      codeFiles,
      planFiles,
    };
  }

  return {
    ok: false,
    reason:
      'Code files under src/, functions/, or scripts/ changed without a stamped plan under docs/plans/YYYYMMDD-HHMM-<slug>.md.',
    codeFiles,
    planFiles,
  };
}

function main() {
  const args = process.argv.slice(2);
  let files = args.filter((arg) => arg !== '--stdin');

  if (args.includes('--stdin')) {
    const stdin = fs.readFileSync(0, 'utf8');
    files = files.concat(stdin.split(/\r?\n/));
  }

  const result = evaluatePlanGate(files);
  if (!result.ok) {
    process.stderr.write(
      `[dev-console plan gate] FAILED: ${result.reason}\n` +
        `Changed code files:\n${result.codeFiles.map((file) => `  - ${file}`).join('\n')}\n`
    );
    process.exit(1);
  }

  process.stdout.write(`[dev-console plan gate] PASSED: ${result.reason}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
