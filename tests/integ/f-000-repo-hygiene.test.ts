import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { assertStagingProjectId } from '../../scripts/seed-staging-data.mjs';

const REPO_ROOT = process.cwd();

test('Repo Hygiene: no credentials, service accounts, or private keys are tracked in git', () => {
  const tracked = execFileSync('git', ['ls-files'], { cwd: REPO_ROOT, encoding: 'utf8' })
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const relPath of tracked) {
    assert.equal(
      /(^|\/)(service-account.*\.json|\.env(\..*)?\.local|\.firebase\/)/.test(relPath),
      false,
      `Forbidden credential/cache file tracked in git: ${relPath}`
    );

    const absPath = path.join(REPO_ROOT, relPath);
    if (!fs.existsSync(absPath) || fs.statSync(absPath).isDirectory()) continue;
    if (/\.(png|jpg|jpeg|webp|ico|pdf|woff2?)$/i.test(relPath)) continue;

    const content = fs.readFileSync(absPath, 'utf8');
    assert.equal(
      /-----BEGIN (?:RSA )?PRIVATE KEY-----/.test(content),
      false,
      `Private key material detected in tracked file: ${relPath}`
    );
  }
});

test('Repo Hygiene: no loose test files sit directly under tests/', () => {
  const entries = fs.readdirSync(path.join(REPO_ROOT, 'tests'), { withFileTypes: true });
  const looseTests = entries
    .filter((e) => e.isFile() && /\.(test|spec)\.(ts|js|mjs)$/.test(e.name))
    .map((e) => e.name);
  assert.deepEqual(
    looseTests,
    [],
    `Loose test files found in tests/ (move to tests/unit, tests/integ, or tests/uat): ${looseTests.join(', ')}`
  );
});

test('Repo Hygiene: staging noindex header and prod-seed guard remain enforced', () => {
  const stagingCfg = JSON.parse(
    fs.readFileSync(path.join(REPO_ROOT, 'firebase.staging.json'), 'utf8')
  ) as { hosting?: { headers?: Array<{ source: string; headers: Array<{ key: string; value: string }> }> } };

  const globalRule = stagingCfg.hosting?.headers?.find((h) => h.source === '**');
  const robots = globalRule?.headers.find((h) => h.key === 'X-Robots-Tag');
  assert.equal(robots?.value, 'noindex, nofollow');

  assert.throws(() => assertStagingProjectId('good-deed-day-au'), /SAFETY ABORT/);
});

test('Repo Hygiene: package.json version matches docs/RELEASES.md App version', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as { version: string };
  const releases = fs.readFileSync(path.join(REPO_ROOT, 'docs', 'RELEASES.md'), 'utf8');
  const match = releases.match(/\*\*App version:\*\*\s*([0-9]+\.[0-9]+\.[0-9]+)/);
  assert.ok(match, 'docs/RELEASES.md must declare **App version:** X.Y.Z');
  assert.equal(pkg.version, match[1], `package.json (${pkg.version}) must match docs/RELEASES.md (${match[1]})`);
});
