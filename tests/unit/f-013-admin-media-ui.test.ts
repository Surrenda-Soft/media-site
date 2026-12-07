import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const adminPageSource = fs.readFileSync(path.resolve('src/pages/AdminPage.tsx'), 'utf8');
const mediaPageSource = fs.readFileSync(path.resolve('src/pages/MediaPage.tsx'), 'utf8');

test('AdminPage Enquiries tab supports Done toggle, light green styling, and Delete confirmation', () => {
  assert.match(adminPageSource, /setEnquiryDone,\s*[\r\n]+\s*deleteEnquiry,/);
  assert.match(adminPageSource, /enq\.done\s*\?\s*\{\s*backgroundColor:\s*'#E8F7EE',\s*borderColor:\s*'#A7DFC0'\s*\}/);
  assert.match(adminPageSource, /\{enq\.done\s*&&\s*\([\s\S]*?>\s*Done\s*<\/span>/);
  assert.match(adminPageSource, /setEnquiryDone\(enq\.id,\s*nextDone\)/);
  assert.match(adminPageSource, /\{enq\.done\s*\?\s*'Undo Done'\s*:\s*'Done'\}/);
  assert.match(adminPageSource, /aria-label=\{`Delete enquiry from \$\{enq\.fullName\}`\}/);
  assert.match(adminPageSource, /setConfirmDialog\(\{[\s\S]*?deleteEnquiry\(enq\.id\)/);
});

test('AdminPage Media Release form supports Full Release Text vs Upload a Document mode using media-releases folder', () => {
  assert.match(adminPageSource, /useState<'text' \| 'document'>\('text'\)/);
  assert.match(adminPageSource, /const \[relPdfUrl,\s*setRelPdfUrl\] = useState\(''\)/);
  assert.match(adminPageSource, /const \[relUploading,\s*setRelUploading\] = useState\(false\)/);
  assert.match(adminPageSource, /resetRelForm[\s\S]*?setRelInputMode\('text'\)[\s\S]*?setRelPdfUrl\(''\)[\s\S]*?setRelUploading\(false\)/);
  assert.match(adminPageSource, /uploadCmsAsset\(file,\s*'media-releases',\s*adminSession\)/);
  assert.match(adminPageSource, /Full Release Text/);
  assert.match(adminPageSource, /Upload a Document/);
  assert.match(adminPageSource, /accept="application\/pdf"/);
  assert.match(adminPageSource, /fullContent:\s*relInputMode === 'text' \? relContent\.trim\(\) : ''/);
  assert.match(adminPageSource, /pdfUrl:\s*relInputMode === 'document' \? relPdfUrl\.trim\(\) : undefined/);
  assert.match(adminPageSource, /setRelPdfUrl\(rel\.pdfUrl \?\? ''\)/);
  assert.match(adminPageSource, /setRelInputMode\(rel\.pdfUrl && !rel\.fullContent \? 'document' : 'text'\)/);
});

test('MediaPage renders new-tab PDF link for document-only releases and View PDF in modal', () => {
  assert.match(mediaPageSource, /isSafeHttpUrl\(url\) \|\| url\.startsWith\('data:application\/pdf'\)/);
  assert.match(mediaPageSource, /!rel\.fullContent && isSafeReleasePdfUrl\(rel\.pdfUrl\)/);
  assert.match(
    mediaPageSource,
    /href=\{rel\.pdfUrl\}[\s\S]*?target="_blank"[\s\S]*?rel="noopener noreferrer"[\s\S]*?className="btn btn-primary btn-sm"[\s\S]*?Read Full Release \(PDF\)/
  );
  assert.match(mediaPageSource, /Read Full Release\s*<\/button>/);
  assert.match(
    mediaPageSource,
    /isSafeReleasePdfUrl\(activeRelease\.pdfUrl\)[\s\S]*?href=\{activeRelease\.pdfUrl\}[\s\S]*?target="_blank"[\s\S]*?View PDF/
  );
});
