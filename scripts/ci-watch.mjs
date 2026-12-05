import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const devConsoleWatcher = path.resolve(process.cwd(), '../dev_console/scripts/ci-pr-watch.mjs');
const args = process.argv.slice(2);

if (fs.existsSync(devConsoleWatcher)) {
  const result = spawnSync(process.execPath, [devConsoleWatcher, ...args], {
    stdio: 'inherit',
  });
  process.exit(result.status ?? 1);
}

const fallback = spawnSync('gh', ['run', 'list', '--limit', '5'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
process.exit(fallback.status ?? 1);
