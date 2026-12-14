import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import {
  DEFAULT_HOME_MEDIA_PAIRS_HEADING,
  DEFAULT_SETTINGS,
  isSafeDocumentUrl,
  normalizeHomeMediaPairs,
  resolveHomeMediaPairsHeading,
  resolveHomeSectionBackgrounds,
} from '../../src/services/campaignRepository.ts';

const ROOT_DIR = process.cwd();

test('isSafeDocumentUrl allows safe http/https, root-relative paths, and PDF data URIs while blocking unsafe URLs', () => {
  assert.equal(isSafeDocumentUrl('/documents/RAA_Statement_of_Support_14_December.pdf'), true);
  assert.equal(isSafeDocumentUrl('https://example.org/doc.pdf'), true);
  assert.equal(isSafeDocumentUrl('data:application/pdf;base64,JVBERi0xLjQ='), true);

  assert.equal(isSafeDocumentUrl(''), false);
  assert.equal(isSafeDocumentUrl('   '), false);
  assert.equal(isSafeDocumentUrl('javascript:alert(1)'), false);
  assert.equal(isSafeDocumentUrl('//evil.example/doc.pdf'), false);
  assert.equal(isSafeDocumentUrl('/documents/../secret.pdf'), false);
});

test('normalizeHomeMediaPairs always returns 3 normalized slots and DEFAULT_SETTINGS starts empty', () => {
  assert.equal(DEFAULT_SETTINGS.homeMediaPairs?.length, 3);
  const defaults = normalizeHomeMediaPairs(DEFAULT_SETTINGS.homeMediaPairs);
  assert.equal(defaults.length, 3);
  assert.deepEqual(defaults[0], { videoUrl: '', pdfUrl: '', pdfLabel: '' });

  const partial = normalizeHomeMediaPairs([
    { videoUrl: 'https://www.youtube.com/shorts/5T2wWJ6v12k', pdfUrl: '/documents/a.pdf', pdfLabel: 'Doc A' },
  ]);
  assert.equal(partial.length, 3);
  assert.equal(partial[0].pdfLabel, 'Doc A');
  assert.deepEqual(partial[1], { videoUrl: '', pdfUrl: '', pdfLabel: '' });
  assert.deepEqual(partial[2], { videoUrl: '', pdfUrl: '', pdfLabel: '' });
});

test('resolveHomeSectionBackgrounds alternates backgrounds cleanly across all 4 visibility combinations', () => {
  // 0 pairs, Story visible -> Story is ivory, Power is white
  assert.deepEqual(resolveHomeSectionBackgrounds(false, true), {
    mediaPairsBg: 'section-ivory',
    storyBg: 'section-ivory',
    powerBg: 'section-white',
  });

  // 0 pairs, Story hidden -> Power is ivory (follows Section 02 white)
  assert.deepEqual(resolveHomeSectionBackgrounds(false, false), {
    mediaPairsBg: 'section-ivory',
    storyBg: 'section-ivory',
    powerBg: 'section-ivory',
  });

  // 1..3 pairs, Story visible -> Pairs is ivory, Story is white, Power is ivory
  assert.deepEqual(resolveHomeSectionBackgrounds(true, true), {
    mediaPairsBg: 'section-ivory',
    storyBg: 'section-white',
    powerBg: 'section-ivory',
  });

  // 1..3 pairs, Story hidden -> Pairs is ivory, Power is white
  assert.deepEqual(resolveHomeSectionBackgrounds(true, false), {
    mediaPairsBg: 'section-ivory',
    storyBg: 'section-white',
    powerBg: 'section-white',
  });
});

test('HomePage places home-media-pairs-section between Founding Members and The Good Deed Day Story', () => {
  const homeSource = fs.readFileSync(path.join(ROOT_DIR, 'src', 'pages', 'HomePage.tsx'), 'utf8');
  const foundingIdx = homeSource.indexOf('Founding Members');
  const pairsIdx = homeSource.indexOf('data-testid="home-media-pairs-section"');
  const storyIdx = homeSource.indexOf('data-testid="home-story-section"');

  assert.ok(foundingIdx !== -1, 'Founding Members must exist in HomePage.tsx');
  assert.ok(pairsIdx > foundingIdx, 'home-media-pairs-section must sit after Founding Members');
  assert.ok(storyIdx > pairsIdx, 'home-story-section must sit after home-media-pairs-section');
  assert.ok(homeSource.includes('resolveHomeSectionBackgrounds'));
});

test('AdminPage renders configuration inputs for all 3 Featured Video & PDF sets', () => {
  const adminSource = fs.readFileSync(path.join(ROOT_DIR, 'src', 'pages', 'AdminPage.tsx'), 'utf8');
  assert.ok(adminSource.includes('Homepage Featured Video & PDF Sets'));
  assert.ok(adminSource.includes('set-media-pairs-heading'));
  assert.ok(adminSource.includes('set-media-pair-video-${idx}'));
  assert.ok(adminSource.includes('set-media-pair-pdf-${idx}'));
  assert.ok(adminSource.includes('set-media-pair-label-${idx}'));
});

test('resolveHomeMediaPairsHeading defaults to Featured Voices & Support Statements and trims custom values', () => {
  assert.equal(DEFAULT_HOME_MEDIA_PAIRS_HEADING, 'Featured Voices & Support Statements');
  assert.equal(DEFAULT_SETTINGS.homeMediaPairsHeading, 'Featured Voices & Support Statements');
  assert.equal(resolveHomeMediaPairsHeading(undefined), 'Featured Voices & Support Statements');
  assert.equal(resolveHomeMediaPairsHeading('   '), 'Featured Voices & Support Statements');
  assert.equal(resolveHomeMediaPairsHeading('  Community Voices & Letters  '), 'Community Voices & Letters');

  const homeSource = fs.readFileSync(path.join(ROOT_DIR, 'src', 'pages', 'HomePage.tsx'), 'utf8');
  assert.ok(homeSource.includes('data-testid="home-media-pairs-heading"'));
});
