import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ALLOWED_SLIDESHOW_MIME_TYPES,
  MAX_SLIDESHOW_IMAGES,
  computeSlideshowDiff,
  listDriveImages,
  resolveDriveFolderId,
} from '../../functions/driveSlideshowSync.js';

test('computeSlideshowDiff separates added/changed, kept, and deleted slides by id and checksum', () => {
  const driveFiles = [
    { id: 'img-1', name: '01.jpg', mimeType: 'image/jpeg', md5Checksum: 'aaa' },
    { id: 'img-2', name: '02.png', mimeType: 'image/png', md5Checksum: 'bbb-updated' },
    { id: 'img-3', name: '03.webp', mimeType: 'image/webp', md5Checksum: 'ccc' },
  ];
  const existing = [
    { id: 'img-1', url: 'https://cdn/1.jpg', alt: '01', order: 0, checksum: 'aaa' },
    { id: 'img-2', url: 'https://cdn/2.png', alt: '02', order: 1, checksum: 'bbb-old' },
    { id: 'img-old', url: 'https://cdn/old.jpg', alt: 'old', order: 2, checksum: 'zzz' },
  ];

  const diff = computeSlideshowDiff(driveFiles, existing);
  assert.equal(diff.toKeep.length, 1);
  assert.equal(diff.toKeep[0].file.id, 'img-1');

  assert.equal(diff.toUpload.length, 2);
  assert.deepEqual(
    diff.toUpload.map((x) => x.file.id),
    ['img-2', 'img-3']
  );

  assert.equal(diff.toDelete.length, 1);
  assert.equal(diff.toDelete[0].id, 'img-old');
});

test('listDriveImages filters allowed image MIME types, natural-sorts, and enforces MAX_SLIDESHOW_IMAGES', async () => {
  const manyFiles = Array.from({ length: 60 }, (_, i) => ({
    id: `f-${i}`,
    name: `photo-${60 - i}.jpg`,
    mimeType: 'image/jpeg',
    md5Checksum: `m-${i}`,
  }));
  manyFiles.push(
    { id: 'pdf-1', name: 'brochure.pdf', mimeType: 'application/pdf', md5Checksum: 'p1' },
    { id: 'doc-1', name: 'notes.txt', mimeType: 'text/plain', md5Checksum: 't1' }
  );

  const mockFetch = async () => ({
    ok: true,
    json: async () => ({ files: manyFiles }),
  });

  const result = await listDriveImages({
    accessToken: 'tok',
    folderId: 'folder-1',
    fetchImpl: mockFetch,
  });

  assert.equal(ALLOWED_SLIDESHOW_MIME_TYPES.has('image/jpeg'), true);
  assert.equal(ALLOWED_SLIDESHOW_MIME_TYPES.has('application/pdf'), false);
  assert.equal(result.length, MAX_SLIDESHOW_IMAGES);
  assert.equal(result[0].name, 'photo-1.jpg');
  assert.equal(result[1].name, 'photo-2.jpg');
  assert.equal(result[9].name, 'photo-10.jpg');
});

test('resolveDriveFolderId returns explicit folderId or resolves by name', async () => {
  const explicit = await resolveDriveFolderId({
    accessToken: 'tok',
    folderId: 'explicit-123',
    fetchImpl: async () => {
      throw new Error('should not call fetch when folderId is provided');
    },
  });
  assert.equal(explicit, 'explicit-123');

  const resolved = await resolveDriveFolderId({
    accessToken: 'tok',
    folderName: 'Good Deed Day Media',
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({ files: [{ id: 'drive-folder-99', name: 'Good Deed Day Media' }] }),
    }),
  });
  assert.equal(resolved, 'drive-folder-99');
});
