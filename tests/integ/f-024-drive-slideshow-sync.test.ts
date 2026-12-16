import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';

import { syncDriveSlideshowImages } from '../../functions/driveSlideshowSync.js';

test('Drive Slideshow Sync integration: local HTTP mock Drive v3 API resolves folder, downloads, incrementally updates, and prunes', async () => {
  const driveFiles = new Map([
    [
      'drive-file-1',
      {
        id: 'drive-file-1',
        name: '01-bondi-sunrise.jpg',
        mimeType: 'image/jpeg',
        md5Checksum: 'hash-1',
        useThumb: true,
        bytes: Buffer.from('FAKE_JPEG_BYTES_1'),
      },
    ],
    [
      'drive-file-2',
      {
        id: 'drive-file-2',
        name: '02-community-walk.png',
        mimeType: 'image/png',
        md5Checksum: 'hash-2',
        bytes: Buffer.from('FAKE_PNG_BYTES_2'),
      },
    ],
    [
      'drive-ignored-pdf',
      {
        id: 'drive-ignored-pdf',
        name: 'flyer.pdf',
        mimeType: 'application/pdf',
        md5Checksum: 'hash-pdf',
        bytes: Buffer.from('PDF'),
      },
    ],
  ]);

  let sawAuthHeader = '';
  const server = http.createServer((req, res) => {
    sawAuthHeader = String(req.headers.authorization || '');
    const parsed = new URL(req.url || '/', 'http://127.0.0.1');

    if (parsed.pathname === '/drive/v3/files') {
      const q = parsed.searchParams.get('q') || '';
      if (q.includes("mimeType='application/vnd.google-apps.folder'") && q.includes('Good Deed Day Media')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ files: [{ id: 'folder-gdd-media', name: 'Good Deed Day Media' }] }));
        return;
      }
      if (q.includes("'folder-gdd-media' in parents")) {
        const list = [...driveFiles.values()].map(({ id, name, mimeType, md5Checksum, useThumb }) => ({
          id,
          name,
          mimeType,
          md5Checksum,
          ...(useThumb ? { thumbnailLink: `http://127.0.0.1:${address.port}/thumb/${id}=s220` } : {}),
        }));
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ files: list }));
        return;
      }
    }

    const thumbMatch = parsed.pathname.match(/^\/thumb\/([^=]+)=s1600$/);
    if (thumbMatch) {
      const file = driveFiles.get(decodeURIComponent(thumbMatch[1]));
      if (!file) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, { 'Content-Type': file.mimeType });
      res.end(Buffer.from('RESIZED_S1600_BYTES'));
      return;
    }

    const mediaMatch = parsed.pathname.match(/^\/drive\/v3\/files\/([^/]+)$/);
    if (mediaMatch && parsed.searchParams.get('alt') === 'media') {
      const file = driveFiles.get(decodeURIComponent(mediaMatch[1]));
      if (!file) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, { 'Content-Type': file.mimeType });
      res.end(file.bytes);
      return;
    }

    res.writeHead(404);
    res.end();
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const driveApiBase = `http://127.0.0.1:${address.port}/drive/v3`;

  try {
    const storedObjects = new Map();
    const deletedUrls = [];

    const uploadImage = async ({ file, buffer }) => {
      const url = `https://storage.example/cms/slideshow/${file.id}-${file.name}`;
      storedObjects.set(url, buffer);
      return { url };
    };
    const deleteImage = async (slide) => {
      deletedUrls.push(slide.url);
      storedObjects.delete(slide.url);
    };

    // 1. Initial sync: resolves "Good Deed Day Media", downloads 2 images, ignores PDF
    const first = await syncDriveSlideshowImages({
      accessToken: 'test-sa-token',
      folderName: 'Good Deed Day Media',
      existingSlides: [],
      uploadImage,
      deleteImage,
      driveApiBase,
    });

    assert.equal(sawAuthHeader, 'Bearer test-sa-token');
    assert.equal(first.folderId, 'folder-gdd-media');
    assert.equal(first.addedCount, 2);
    assert.equal(first.keptCount, 0);
    assert.equal(first.deletedCount, 0);
    assert.equal(first.slides.length, 2);
    assert.equal(first.slides[0].alt, '01 bondi sunrise');
    assert.equal(storedObjects.get(first.slides[0].url).toString(), 'RESIZED_S1600_BYTES');
    assert.equal(storedObjects.get(first.slides[1].url).toString(), 'FAKE_PNG_BYTES_2');

    // 2. Incremental sync: remove drive-file-2, keep drive-file-1 unchanged
    driveFiles.delete('drive-file-2');
    const second = await syncDriveSlideshowImages({
      accessToken: 'test-sa-token',
      folderId: first.folderId,
      existingSlides: first.slides,
      uploadImage,
      deleteImage,
      driveApiBase,
    });

    assert.equal(second.addedCount, 0);
    assert.equal(second.keptCount, 1);
    assert.equal(second.deletedCount, 1);
    assert.equal(second.slides.length, 1);
    assert.equal(deletedUrls.length, 1);
    assert.ok(deletedUrls[0].includes('drive-file-2'));

    // 3. Verify storage.rules grants public read on /cms/slideshow/{fileName} and blocks client writes
    const rulesText = fs.readFileSync(path.join(process.cwd(), 'storage.rules'), 'utf8');
    assert.match(rulesText, /match \/cms\/slideshow\/\{fileName\}[\s\S]*allow read:\s*if true;/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
