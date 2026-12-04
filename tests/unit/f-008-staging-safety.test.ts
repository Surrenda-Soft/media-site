import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { assertStagingProjectId, buildStagingSeedPayload } from '../../scripts/seed-staging-data.mjs';

test('assertStagingProjectId blocks production project and allows staging project', () => {
  assert.throws(() => assertStagingProjectId('good-deed-day-au'), /SAFETY ABORT/);
  assert.throws(() => assertStagingProjectId('good-deed-day-au', true), /SAFETY ABORT/);
  assert.throws(() => assertStagingProjectId('my-random-prod-app'), /SAFETY ABORT/);
  assert.doesNotThrow(() => assertStagingProjectId('good-deed-day-au-staging'));
});

test('firebase.staging.json configures X-Robots-Tag noindex, nofollow for all hosting routes', () => {
  const cfgPath = path.resolve(process.cwd(), 'firebase.staging.json');
  assert.equal(fs.existsSync(cfgPath), true);
  const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  const globalHeaderRule = parsed.hosting.headers.find((h) => h.source === '**');
  assert.ok(globalHeaderRule, 'Expected global ** header rule in firebase.staging.json');
  const robotsHeader = globalHeaderRule.headers.find((h) => h.key === 'X-Robots-Tag');
  assert.equal(robotsHeader?.value, 'noindex, nofollow');
});

test('buildStagingSeedPayload includes all 8 states, published+draft CMS items, and enquiries', () => {
  const payload = buildStagingSeedPayload('2026-12-04T00:00:00.000Z');
  assert.equal(payload.goodDeeds.length, 8);
  assert.equal(payload.mapSnapshot.statesParticipating, 8);
  assert.equal(payload.enquiries.length, 2);
  assert.ok(payload.adminDrafts.statements.some((s) => s.status === 'draft'));
  assert.equal(
    payload.publicSiteContent.statements.some((s) => s.status === 'draft'),
    false
  );
});
