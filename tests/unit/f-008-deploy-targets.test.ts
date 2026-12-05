import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { detectDeployTargets } from '../../scripts/detect-deploy-targets.mjs';
import { parseServiceAccountJson } from '../../scripts/service-account.mjs';

test('detectDeployTargets maps frontend/config changes to hosting only', () => {
  assert.deepEqual(detectDeployTargets(['src/pages/HomePage.tsx', 'public/images/bondi-hero.jpg']), [
    'hosting',
  ]);
  assert.deepEqual(detectDeployTargets(['index.html', 'package.json']), ['hosting']);
});

test('detectDeployTargets maps functions, rules, indexes, and storage accurately', () => {
  assert.deepEqual(detectDeployTargets(['functions/index.js', 'functions/profanityFilter.js']), [
    'functions',
  ]);
  assert.deepEqual(detectDeployTargets(['firestore.rules']), ['firestore:rules']);
  assert.deepEqual(detectDeployTargets(['firestore.indexes.json']), ['firestore:indexes']);
  assert.deepEqual(detectDeployTargets(['storage.rules']), ['storage']);
});

test('detectDeployTargets orders backend targets before hosting on mixed changes', () => {
  assert.deepEqual(
    detectDeployTargets([
      'src/pages/LightUpAustraliaPage.tsx',
      'functions/index.js',
      'firestore.rules',
      'storage.rules',
    ]),
    ['firestore:rules', 'storage', 'functions', 'hosting']
  );
});

test('detectDeployTargets returns empty array for docs and test-only changes', () => {
  assert.deepEqual(
    detectDeployTargets([
      'docs/plans/20261203-1632-selective-firebase-deploy-ci.md',
      'tests/unit/f-008-deploy-targets.test.ts',
      'tests/uat/f-006-socials.spec.ts',
      'README.md',
    ]),
    []
  );
});

test('deploy.yml workflow exists and uses scripts/detect-deploy-targets.mjs', () => {
  const workflowPath = path.resolve(process.cwd(), '.github/workflows/deploy.yml');
  assert.equal(fs.existsSync(workflowPath), true);
  const content = fs.readFileSync(workflowPath, 'utf8');
  assert.ok(content.includes('scripts/detect-deploy-targets.mjs'));
  assert.ok(content.includes('npm test'));
  assert.ok(content.includes('npm run test:integ'));
  assert.ok(content.includes('npm run test:uat'));
  assert.ok(content.includes('npm run lint'));
  assert.ok(content.includes('npm run build'));
  assert.ok(content.includes('google-github-actions/auth@v2'));
  assert.ok(content.includes('--non-interactive'));
});

test('rollup-map.yml avoids job-level secrets in if, uses manual workflow_dispatch --rebuild, and ci:watch script exists', () => {
  const rollupPath = path.resolve(process.cwd(), '.github/workflows/rollup-map.yml');
  const rollupContent = fs.readFileSync(rollupPath, 'utf8');
  assert.equal(/^\s*if:\s*.*secrets\./m.test(rollupContent), false);
  assert.ok(rollupContent.includes('id: secret_check'));
  assert.equal(rollupContent.includes('*/15'), false);
  assert.ok(rollupContent.includes('workflow_dispatch:'));
  assert.ok(rollupContent.includes('--rebuild'));

  const pkg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8')) as {
    scripts?: Record<string, string>;
  };
  assert.equal(pkg.scripts?.['ci:watch'], 'node scripts/ci-watch.mjs');
  assert.equal(fs.existsSync(path.resolve(process.cwd(), 'scripts/ci-watch.mjs')), true);
});

test('parseServiceAccountJson handles plain JSON, UTF-8 BOM, base64, and invalid payloads safely', () => {
  const sample = { type: 'service_account', project_id: 'good-deed-day-au', client_email: 'sa@test.iam.gserviceaccount.com' };
  const json = JSON.stringify(sample);

  assert.deepEqual(parseServiceAccountJson(json), sample);
  assert.deepEqual(parseServiceAccountJson(`\uFEFF  ${json}\n`), sample);

  const b64 = Buffer.from(`\uFEFF${json}`, 'utf8').toString('base64');
  assert.deepEqual(parseServiceAccountJson(b64), sample);

  assert.throws(() => parseServiceAccountJson('not-valid-secret-payload'), /Invalid service account JSON payload/);
  assert.throws(() => parseServiceAccountJson('   '), /empty/);
});
