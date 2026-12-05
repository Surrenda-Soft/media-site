import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const rootDir = process.cwd();

test('Founding Members logos and Statement of Support PDF exist in public/', () => {
  const requiredAssets = [
    'public/assets/logos/christian-alliance-council-logo.png',
    'public/assets/logos/rabbinical-association-of-australasia-logo.png',
    'public/documents/RAA_Statement_of_Support_14_December.pdf',
  ];

  for (const relPath of requiredAssets) {
    const absPath = path.resolve(rootDir, relPath);
    assert.equal(fs.existsSync(absPath), true, `Expected ${relPath} to exist`);
    assert.ok(fs.statSync(absPath).size > 0, `Expected ${relPath} to be non-empty`);
  }
});

test('HomePage renders Founding Members heading, both logos, and Statement of Support PDF link', () => {
  const homePagePath = path.resolve(rootDir, 'src/pages/HomePage.tsx');
  const source = fs.readFileSync(homePagePath, 'utf8');

  assert.match(source, /Founding Members/);
  assert.match(source, /\/assets\/logos\/christian-alliance-council-logo\.png/);
  assert.match(source, /alt="Christian Alliance Council"/);
  assert.match(source, /\/assets\/logos\/rabbinical-association-of-australasia-logo\.png/);
  assert.match(source, /alt="Rabbinical Association of Australasia"/);
  assert.match(source, /\/documents\/RAA_Statement_of_Support_14_December\.pdf/);
  assert.match(source, /target="_blank"/);
  assert.match(source, /Statement of Support/);
});
