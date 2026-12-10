import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT_DIR = process.cwd();

test('Facebook preview screenshot asset exists and is non-empty', () => {
  const imgPath = path.join(ROOT_DIR, 'public', 'images', 'facebook-gooddeedday26-preview.png');
  assert.equal(fs.existsSync(imgPath), true, 'facebook-gooddeedday26-preview.png must exist');
  const stats = fs.statSync(imgPath);
  assert.ok(stats.size > 10_000, 'facebook-gooddeedday26-preview.png must be a valid non-empty PNG');
});

test('FacebookPreviewCard links to https://www.facebook.com/gooddeedday26/ with new-tab attrs and preview image', () => {
  const cardSource = fs.readFileSync(
    path.join(ROOT_DIR, 'src', 'components', 'FacebookPreviewCard.tsx'),
    'utf8'
  );
  assert.ok(cardSource.includes('https://www.facebook.com/gooddeedday26/'));
  assert.ok(cardSource.includes('target="_blank"'));
  assert.ok(cardSource.includes('rel="noopener noreferrer"'));
  assert.ok(cardSource.includes('/images/facebook-gooddeedday26-preview.png'));
  assert.ok(cardSource.includes('preview-card-link'));
});

test('HomePage places the Facebook preview section directly above the OneMitzvah section', () => {
  const homeSource = fs.readFileSync(path.join(ROOT_DIR, 'src', 'pages', 'HomePage.tsx'), 'utf8');
  const fbIdx = homeSource.indexOf('data-testid="home-facebook-section"');
  const cardIdx = homeSource.indexOf('<FacebookPreviewCard />');
  const oneMitzvahIdx = homeSource.indexOf('Global Movement · onemitzvah.org');

  assert.ok(fbIdx !== -1, 'HomePage must render home-facebook-section');
  assert.ok(cardIdx > fbIdx, 'HomePage must render FacebookPreviewCard inside home-facebook-section');
  assert.ok(oneMitzvahIdx > cardIdx, 'HomePage Facebook section must sit above OneMitzvah section');
});

test('SocialsPage places the Facebook preview section directly above the tips section', () => {
  const socialsSource = fs.readFileSync(path.join(ROOT_DIR, 'src', 'pages', 'SocialsPage.tsx'), 'utf8');
  const fbIdx = socialsSource.indexOf('data-testid="socials-facebook-section"');
  const cardIdx = socialsSource.indexOf('<FacebookPreviewCard />');
  const tipsIdx = socialsSource.indexOf('Use #GoodDeedDay');

  assert.ok(fbIdx !== -1, 'SocialsPage must render socials-facebook-section');
  assert.ok(cardIdx > fbIdx, 'SocialsPage must render FacebookPreviewCard inside socials-facebook-section');
  assert.ok(tipsIdx > cardIdx, 'SocialsPage Facebook section must sit above Use #GoodDeedDay tips section');
});
