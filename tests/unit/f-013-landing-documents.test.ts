import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const VISION_PDF = 'Good Deed Day – Foundational Vision and PurposeV4.pdf';
const STORY_PDF = 'Good Deed Day – The Story Behind the National Initiative – Michael J SmithV2.pdf';

const VISION_PDF_HREF =
  '/documents/Good%20Deed%20Day%20%E2%80%93%20Foundational%20Vision%20and%20PurposeV4.pdf';
const STORY_PDF_HREF =
  '/documents/Good%20Deed%20Day%20%E2%80%93%20The%20Story%20Behind%20the%20National%20Initiative%20%E2%80%93%20Michael%20J%20SmithV2.pdf';

test('F-013 vision and story PDFs exist in public/documents and are non-empty', () => {
  for (const filename of [VISION_PDF, STORY_PDF]) {
    const filePath = path.resolve('public/documents', filename);
    assert.ok(fs.existsSync(filePath), `Expected ${filename} in public/documents`);
    const stat = fs.statSync(filePath);
    assert.ok(stat.size > 0, `Expected ${filename} to be non-empty`);
  }
});

test('HomePage updates Section 09 eyebrow and Section 02 new-tab PDF links', () => {
  const homePage = fs.readFileSync(path.resolve('src/pages/HomePage.tsx'), 'utf8');

  assert.match(homePage, /<span className="eyebrow">Partners and Supporting Organisations<\/span>/);

  assert.ok(homePage.includes(`href="${VISION_PDF_HREF}"`), 'Expected Foundational Vision PDF href in HomePage.tsx');
  assert.ok(homePage.includes(`href="${STORY_PDF_HREF}"`), 'Expected Story Behind the National Initiative PDF href in HomePage.tsx');

  assert.match(
    homePage,
    new RegExp(
      `href="${VISION_PDF_HREF.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')}"[\\s\\S]*?target="_blank"[\\s\\S]*?rel="noopener noreferrer"[\\s\\S]*?Read Our National Vision and Statement`
    )
  );

  assert.match(
    homePage,
    new RegExp(
      `href="${STORY_PDF_HREF.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')}"[\\s\\S]*?target="_blank"[\\s\\S]*?rel="noopener noreferrer"[\\s\\S]*?The Story Behind the National Initiative`
    )
  );
});

test('Footer retains /vision National Vision & Statement link', () => {
  const footer = fs.readFileSync(path.resolve('src/components/Footer.tsx'), 'utf8');
  assert.match(footer, /href="\/vision"/);
  assert.match(footer, /National Vision & Statement/);
});
