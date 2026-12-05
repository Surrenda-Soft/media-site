import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const REPO_ROOT = process.cwd();

test('Firestore Rules Contract: enforces auth claims, write-log isolation, and default deny', () => {
  const rules = fs.readFileSync(path.join(REPO_ROOT, 'firestore.rules'), 'utf8');

  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /function\s+isAdminOrEditor\(\)/);
  assert.match(rules, /request\.auth\.token\.admin\s*==\s*true\s*\|\|\s*request\.auth\.token\.editor\s*==\s*true/);

  // Public snapshots: single-doc get only, no list, admin write
  assert.match(rules, /match\s+\/publicSnapshots\/\{docId\}[\s\S]*allow\s+get:/);
  assert.match(rules, /match\s+\/publicSnapshots\/\{docId\}[\s\S]*allow\s+list:\s*if\s+false;/);
  assert.match(rules, /match\s+\/publicSnapshots\/\{docId\}[\s\S]*allow\s+write:\s*if\s+isAdminOrEditor\(\);/);

  // Public write-logs: create-only for public, admin-only read/update/delete
  assert.match(rules, /match\s+\/goodDeeds\/\{id\}[\s\S]*allow\s+create:\s*if\s+isValidGoodDeedCreate/);
  assert.match(rules, /match\s+\/goodDeeds\/\{id\}[\s\S]*allow\s+read,\s*update,\s*delete:\s*if\s+isAdminOrEditor\(\);/);
  assert.match(rules, /match\s+\/contactEnquiries\/\{id\}[\s\S]*allow\s+create:\s*if\s+isValidContactEnquiryCreate/);
  assert.match(rules, /match\s+\/contactEnquiries\/\{id\}[\s\S]*allow\s+read,\s*update,\s*delete:\s*if\s+isAdminOrEditor\(\);/);

  // Admin drafts & settings protected
  assert.match(rules, /match\s+\/campaignSettings\/\{docId\}[\s\S]*allow\s+read,\s*write:\s*if\s+isAdminOrEditor\(\);/);

  // systemMeta & default deny-all
  assert.match(rules, /match\s+\/systemMeta\/\{docId\}[\s\S]*allow\s+read,\s*write:\s*if\s+false;/);
  assert.match(rules, /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;\s*\}/);
});

test('Storage Rules Contract: enforces admin CMS uploads, size/MIME limits, and default deny', () => {
  const rules = fs.readFileSync(path.join(REPO_ROOT, 'storage.rules'), 'utf8');

  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /function\s+isAdminOrEditor\(\)/);
  assert.match(rules, /request\.resource\.size\s*<=\s*10\s*\*\s*1024\s*\*\s*1024/);
  assert.match(rules, /match\s+\/cms\/\{folder\}\/\{fileName\}[\s\S]*isAdminOrEditor\(\)[\s\S]*isAllowedCmsAsset\(\)/);
  assert.match(rules, /match\s+\/submissions\/\{folder\}\/\{fileName\}[\s\S]*allow\s+update,\s*delete:[\s\S]*isAdminOrEditor\(\)/);
  assert.match(rules, /match\s+\/\{allPaths=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;\s*\}/);
});
