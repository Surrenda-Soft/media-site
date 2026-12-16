export const DEFAULT_DRIVE_FOLDER_NAME = 'Good Deed Day - Media';
export const DEFAULT_DRIVE_FOLDER_ID = '10uzi4M0Q40ySOuqgr0JxVSCbV6DrJEov';
export const ALLOWED_SLIDESHOW_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const MAX_SLIDESHOW_IMAGES = 50;

const DEFAULT_DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';

function sanitizeAltFromFilename(name) {
  return String(name || '')
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeDriveQueryValue(val) {
  return String(val || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

/**
 * Resolve a Google Drive folder ID either from an explicit ID or by searching by folder name.
 */
export async function resolveDriveFolderId({
  accessToken,
  folderId = '',
  folderName = DEFAULT_DRIVE_FOLDER_NAME,
  fetchImpl = fetch,
  driveApiBase = DEFAULT_DRIVE_API_BASE,
}) {
  const trimmedId = String(folderId || '').trim();
  if (trimmedId) return trimmedId;

  const targetName = String(folderName || DEFAULT_DRIVE_FOLDER_NAME).trim();
  const q = `mimeType='application/vnd.google-apps.folder' and name='${escapeDriveQueryValue(targetName)}' and trashed=false`;
  const url = `${driveApiBase}/files?q=${encodeURIComponent(q)}&fields=${encodeURIComponent('files(id,name)')}&includeItemsFromAllDrives=true&supportsAllDrives=true`;

  const res = await fetchImpl(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Drive folder lookup failed (${res.status}): ${errText}`);
  }
  const data = await res.json();
  const match = Array.isArray(data?.files) ? data.files[0] : null;
  if (!match?.id) {
    throw new Error(`Google Drive folder "${targetName}" not found or not shared with service account.`);
  }
  return match.id;
}

/**
 * List image files inside a Google Drive folder, filtered by allowed MIME types and naturally sorted.
 */
export async function listDriveImages({
  accessToken,
  folderId,
  fetchImpl = fetch,
  driveApiBase = DEFAULT_DRIVE_API_BASE,
}) {
  const q = `'${escapeDriveQueryValue(folderId)}' in parents and trashed=false`;
  const url = `${driveApiBase}/files?q=${encodeURIComponent(q)}&fields=${encodeURIComponent('files(id,name,mimeType,md5Checksum,modifiedTime,size,thumbnailLink)')}&pageSize=100&includeItemsFromAllDrives=true&supportsAllDrives=true`;

  const res = await fetchImpl(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Drive image listing failed (${res.status}): ${errText}`);
  }
  const data = await res.json();
  const files = Array.isArray(data?.files) ? data.files : [];

  return files
    .filter((file) => file && file.id && ALLOWED_SLIDESHOW_MIME_TYPES.has(file.mimeType))
    .sort((a, b) => {
      const nameCmp = String(a.name || '').localeCompare(String(b.name || ''), undefined, {
        numeric: true,
        sensitivity: 'base',
      });
      return nameCmp !== 0 ? nameCmp : String(a.id).localeCompare(String(b.id));
    })
    .slice(0, MAX_SLIDESHOW_IMAGES);
}

/**
 * Compute added/changed, unchanged, and removed slides keyed by Drive file ID.
 */
export function computeSlideshowDiff(driveFiles, existingSlides = []) {
  const existingById = new Map();
  for (const slide of Array.isArray(existingSlides) ? existingSlides : []) {
    if (slide && slide.id) existingById.set(slide.id, slide);
  }

  const driveIds = new Set();
  const toUpload = [];
  const toKeep = [];

  driveFiles.forEach((file, index) => {
    driveIds.add(file.id);
    const checksum = file.md5Checksum || file.modifiedTime || '';
    const existing = existingById.get(file.id);
    if (existing && existing.url && existing.checksum === checksum) {
      toKeep.push({ file, existing, order: index });
    } else {
      toUpload.push({ file, checksum, order: index });
    }
  });

  const toDelete = [];
  for (const slide of Array.isArray(existingSlides) ? existingSlides : []) {
    if (slide && slide.id && !driveIds.has(slide.id)) {
      toDelete.push(slide);
    }
  }

  return { toUpload, toKeep, toDelete };
}

/**
 * Sync images from Google Drive into storage via injected upload/delete adapters.
 */
export async function syncDriveSlideshowImages({
  accessToken,
  folderId = '',
  folderName = DEFAULT_DRIVE_FOLDER_NAME,
  existingSlides = [],
  uploadImage,
  deleteImage = async () => {},
  fetchImpl = fetch,
  driveApiBase = DEFAULT_DRIVE_API_BASE,
}) {
  const resolvedFolderId = await resolveDriveFolderId({
    accessToken,
    folderId,
    folderName,
    fetchImpl,
    driveApiBase,
  });

  const driveFiles = await listDriveImages({
    accessToken,
    folderId: resolvedFolderId,
    fetchImpl,
    driveApiBase,
  });

  const { toUpload, toKeep, toDelete } = computeSlideshowDiff(driveFiles, existingSlides);
  const nextSlides = [];

  for (const { file, existing, order } of toKeep) {
    nextSlides.push({
      id: file.id,
      url: existing.url,
      alt: existing.alt || sanitizeAltFromFilename(file.name) || 'Good Deed Day community photo',
      order,
      checksum: existing.checksum || '',
    });
  }

  for (const { file, checksum, order } of toUpload) {
    let fileRes = null;
    if (typeof file.thumbnailLink === 'string' && file.thumbnailLink.trim()) {
      const sizedThumbUrl = file.thumbnailLink.trim().replace(/=s\d+$/, '=s1600');
      try {
        const thumbRes = await fetchImpl(sizedThumbUrl, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (thumbRes.ok) {
          fileRes = thumbRes;
        }
      } catch {
        // Fall back to alt=media download
      }
    }
    if (!fileRes) {
      const downloadUrl = `${driveApiBase}/files/${encodeURIComponent(file.id)}?alt=media&supportsAllDrives=true`;
      fileRes = await fetchImpl(downloadUrl, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
    }
    if (!fileRes.ok) {
      throw new Error(`Drive download failed for ${file.id} (${fileRes.status})`);
    }
    const arrayBuf = await fileRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    const contentType = fileRes.headers?.get?.('content-type') || file.mimeType;
    const uploaded = await uploadImage({
      file,
      buffer,
      mimeType: contentType,
      order,
    });
    nextSlides.push({
      id: file.id,
      url: uploaded.url,
      alt: sanitizeAltFromFilename(file.name) || 'Good Deed Day community photo',
      order,
      checksum,
    });
  }

  for (const removed of toDelete) {
    await deleteImage(removed);
  }

  nextSlides.sort((a, b) => a.order - b.order);

  return {
    folderId: resolvedFolderId,
    slides: nextSlides,
    syncedAt: new Date().toISOString(),
    addedCount: toUpload.length,
    keptCount: toKeep.length,
    deletedCount: toDelete.length,
  };
}
