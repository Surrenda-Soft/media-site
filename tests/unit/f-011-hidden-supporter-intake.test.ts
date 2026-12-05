import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { loadStoreState, normalizeWebsiteUrl, submitEnquiryToStore } from '../../src/services/campaignRepository.ts';
import { extractManagedStorageObjectPath } from '../../src/services/mediaUpload.ts';

test('Supporting organisation submission auto-creates a draft organisation with logoUrl', async () => {
  const initial = loadStoreState();
  const res = await submitEnquiryToStore(initial, {
    fullName: 'Jane Director',
    organisation: 'SurrendaSoft',
    orgCategory: 'Software Technology Company',
    websiteUrl: 'https://surrendasoft.com',
    logoUrl: 'https://firebasestorage.googleapis.com/v0/b/test/o/submissions%2Flogos%2Flogo.png?alt=media',
    email: 'jane@surrendasoft.com',
    category: 'Supporting organisation',
    message: 'Happy to support Good Deed Day.',
    consentAccepted: true,
  });

  assert.equal(res.ok, true);
  if (!res.ok) return;

  assert.equal(res.nextState.enquiries.length, initial.enquiries.length + 1);
  assert.equal(res.nextState.organisations.length, initial.organisations.length + 1);

  const createdOrg = res.nextState.organisations[res.nextState.organisations.length - 1];
  assert.equal(createdOrg.name, 'SurrendaSoft');
  assert.equal(createdOrg.category, 'Software Technology Company');
  assert.equal(createdOrg.website, 'https://surrendasoft.com');
  assert.equal(
    createdOrg.logoUrl,
    'https://firebasestorage.googleapis.com/v0/b/test/o/submissions%2Flogos%2Flogo.png?alt=media'
  );
  assert.equal(createdOrg.status, 'draft');
});

test('Leader Statement of Support submission auto-creates a draft statement with photoUrl', async () => {
  const initial = loadStoreState();
  const res = await submitEnquiryToStore(initial, {
    fullName: 'Andrew',
    position: 'Director',
    organisation: 'SS',
    statementText: 'Together we can bring kindness to every neighbourhood.',
    photoUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    email: 'andrew@example.org.au',
    category: 'Statement of Support',
    message: 'Together we can bring kindness to every neighbourhood.',
    consentAccepted: true,
  });

  assert.equal(res.ok, true);
  if (!res.ok) return;

  assert.equal(res.nextState.statements.length, initial.statements.length + 1);
  const createdStmt = res.nextState.statements[res.nextState.statements.length - 1];
  assert.equal(createdStmt.fullName, 'Andrew');
  assert.equal(createdStmt.position, 'Director');
  assert.equal(createdStmt.organisation, 'SS');
  assert.equal(createdStmt.statement, 'Together we can bring kindness to every neighbourhood.');
  assert.ok(createdStmt.photoUrl?.startsWith('data:image/png;base64,'));
  assert.equal(createdStmt.status, 'draft');
});

test('submitEnquiryToStore rejects unsafe logoUrl or photoUrl protocols', async () => {
  const initial = loadStoreState();
  const badLogo = await submitEnquiryToStore(initial, {
    fullName: 'Test User',
    organisation: 'Test Org',
    logoUrl: 'javascript:alert(1)',
    email: 'test@example.org.au',
    category: 'Supporting organisation',
    message: 'Hello',
    consentAccepted: true,
  });
  assert.equal(badLogo.ok, false);

  const badPhoto = await submitEnquiryToStore(initial, {
    fullName: 'Test Leader',
    photoUrl: 'ftp://example.com/photo.png',
    email: 'leader@example.org.au',
    category: 'Statement of Support',
    statementText: 'Support statement',
    message: 'Support statement',
    consentAccepted: true,
  });
  assert.equal(badPhoto.ok, false);
});

test('No-index and storage rules config protect /supportus-today-gdday and /submissions/', () => {
  const robotsPath = path.resolve(process.cwd(), 'public/robots.txt');
  assert.equal(fs.existsSync(robotsPath), true);
  const robots = fs.readFileSync(robotsPath, 'utf8');
  assert.ok(robots.includes('Disallow: /supportus-today-gdday'));
  assert.ok(robots.includes('Disallow: /admin'));

  const firebaseJson = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'firebase.json'), 'utf8')) as {
    hosting?: { headers?: Array<{ source: string; headers: Array<{ key: string; value: string }> }> };
  };
  const noIndexHeader = firebaseJson.hosting?.headers?.find((h) => h.source.includes('supportus-today-gdday'));
  assert.ok(noIndexHeader, 'Expected X-Robots-Tag header block in firebase.json');
  assert.ok(
    noIndexHeader.headers.some((hdr) => hdr.key === 'X-Robots-Tag' && hdr.value.includes('noindex')),
    'Expected noindex in X-Robots-Tag'
  );

  const storageRules = fs.readFileSync(path.resolve(process.cwd(), 'storage.rules'), 'utf8');
  assert.ok(storageRules.includes('match /submissions/{folder}/{fileName}'));
  assert.ok(storageRules.includes('allow create: if folder in [\'logos\', \'photos\']'));
});

test('normalizeWebsiteUrl and submitEnquiryToStore accept bare domains and reject unsafe URLs', async () => {
  assert.equal(normalizeWebsiteUrl(''), '');
  assert.equal(normalizeWebsiteUrl('surrendasoft.com'), 'https://surrendasoft.com');
  assert.equal(normalizeWebsiteUrl('www.example.org.au/about'), 'https://www.example.org.au/about');
  assert.equal(normalizeWebsiteUrl('http://example.org.au'), 'http://example.org.au');
  assert.equal(normalizeWebsiteUrl('https://example.org.au'), 'https://example.org.au');
  assert.equal(normalizeWebsiteUrl('javascript:alert(1)'), null);
  assert.equal(normalizeWebsiteUrl('ftp://example.com'), null);
  assert.equal(normalizeWebsiteUrl('not a url'), null);

  const initial = loadStoreState();
  const res = await submitEnquiryToStore(initial, {
    fullName: 'Jane Director',
    organisation: 'SurrendaSoft',
    websiteUrl: 'surrendasoft.com',
    email: 'jane@surrendasoft.com',
    category: 'Supporting organisation',
    message: 'Supporting Good Deed Day.',
    consentAccepted: true,
  });

  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.enquiry.websiteUrl, 'https://surrendasoft.com');
  const createdOrg = res.nextState.organisations[res.nextState.organisations.length - 1];
  assert.equal(createdOrg.website, 'https://surrendasoft.com');
});

test('extractManagedStorageObjectPath validates Firebase Storage URLs for cleanup', () => {
  const bucket = 'good-deed-day-au.firebasestorage.app';
  assert.equal(
    extractManagedStorageObjectPath(
      `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o/submissions%2Flogos%2F123-logo.png?alt=media&token=abc`,
      bucket
    ),
    'submissions/logos/123-logo.png'
  );
  assert.equal(
    extractManagedStorageObjectPath(
      `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o/cms%2Fphotos%2Fheadshot.jpg?alt=media`,
      bucket
    ),
    'cms/photos/headshot.jpg'
  );
  assert.equal(
    extractManagedStorageObjectPath('https://example.com/logo.png', bucket),
    null
  );
  assert.equal(
    extractManagedStorageObjectPath('data:image/png;base64,AAA', bucket),
    null
  );
  assert.equal(
    extractManagedStorageObjectPath(
      `https://firebasestorage.googleapis.com/v0/b/other-bucket/o/submissions%2Flogos%2Flogo.png?alt=media`,
      bucket
    ),
    null
  );
  assert.equal(
    extractManagedStorageObjectPath(
      `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o/submissions%2Flogos%2F..%2Fsecret.png?alt=media`,
      bucket
    ),
    null
  );
});
