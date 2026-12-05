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

test('Footer renders Christian Alliance Council white logo on left, links in middle, and Good Deed Day on right', () => {
  const whiteLogoPath = path.resolve(rootDir, 'public/assets/logos/christian-alliance-council-logo-white.png');
  assert.equal(fs.existsSync(whiteLogoPath), true, 'Expected christian-alliance-council-logo-white.png to exist');
  assert.ok(fs.statSync(whiteLogoPath).size > 0, 'Expected christian-alliance-council-logo-white.png to be non-empty');

  const footerPath = path.resolve(rootDir, 'src/components/Footer.tsx');
  const footerSource = fs.readFileSync(footerPath, 'utf8');

  assert.match(footerSource, /\/assets\/logos\/christian-alliance-council-logo-white\.png/);
  assert.match(
    footerSource,
    /Initiated by the Christian Alliance Council of NSW, bringing together faith leaders, community\s+organisations and people across Australia\./
  );

  const cacIdx = footerSource.indexOf('christian-alliance-council-logo-white.png');
  const campaignIdx = footerSource.indexOf('>Campaign<');
  const governanceIdx = footerSource.indexOf('>Governance<');
  const gddIdx = footerSource.indexOf('GoodDeedLogo-Transparent-White.png');

  assert.ok(cacIdx !== -1 && campaignIdx !== -1 && governanceIdx !== -1 && gddIdx !== -1);
  assert.ok(cacIdx < campaignIdx && campaignIdx < governanceIdx && governanceIdx < gddIdx);
});
