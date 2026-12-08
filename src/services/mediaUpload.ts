import type { AdminSession } from './adminAuth.ts';

export type CmsAssetFolder = 'logos' | 'photos' | 'resources' | 'media-releases';

const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']);
const ALLOWED_DOC_TYPES = new Set(['application/pdf']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateUploadFile(file: {
  name: string;
  type: string;
  size: number;
}): { ok: true; kind: 'image' | 'pdf' } | { ok: false; error: string } {
  const isImage = ALLOWED_IMAGE_TYPES.has(file.type);
  const isPdf = ALLOWED_DOC_TYPES.has(file.type);

  if (!isImage && !isPdf) {
    return {
      ok: false,
      error: 'Unsupported file type. Please upload PNG, JPG, WebP, SVG, or PDF.',
    };
  }
  if (isImage && file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: 'Images and logos must be 5 MB or smaller.' };
  }
  if (isPdf && file.size > MAX_PDF_BYTES) {
    return { ok: false, error: 'PDF documents must be 10 MB or smaller.' };
  }
  return { ok: true, kind: isImage ? 'image' : 'pdf' };
}

function getStorageBucket(
  env: Record<string, string | undefined> = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {}
): string | null {
  const bucket = env.VITE_FIREBASE_STORAGE_BUCKET?.trim();
  return bucket || null;
}

function sanitizeFileName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'asset';
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export function getStorageBaseUrl(
  env: Record<string, string | undefined> = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {}
): string {
  const emulatorHost = env.VITE_FIREBASE_STORAGE_EMULATOR_HOST?.trim();
  return emulatorHost ? `http://${emulatorHost}` : 'https://firebasestorage.googleapis.com';
}

export async function uploadCmsAsset(
  file: File,
  folder: CmsAssetFolder,
  session: AdminSession | null
): Promise<{ ok: true; url: string; fileFormat: string } | { ok: false; error: string }> {
  const check = validateUploadFile(file);
  if (!check.ok) return check;

  const formatLabel =
    file.type === 'image/svg+xml'
      ? 'SVG'
      : file.type === 'image/png'
        ? 'PNG'
        : file.type === 'image/jpeg'
          ? 'JPG'
          : file.type === 'image/webp'
            ? 'WEBP'
            : 'PDF';

  const bucket = getStorageBucket();
  if (bucket && session?.mode === 'firebase' && session.idToken) {
    const storageBase = getStorageBaseUrl();
    const objectPath = `cms/${folder}/${Date.now()}-${sanitizeFileName(file.name)}`;
    const uploadUrl = `${storageBase}/v0/b/${encodeURIComponent(bucket)}/o?uploadType=media&name=${encodeURIComponent(objectPath)}`;
    const res = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.idToken}`,
        'Content-Type': file.type,
      },
      body: file,
    });
    if (!res.ok) {
      return { ok: false, error: `Firebase Storage upload failed (${res.status}).` };
    }
    const meta = (await res.json()) as { downloadTokens?: string };
    const tokenParam = meta.downloadTokens ? `&token=${encodeURIComponent(meta.downloadTokens)}` : '';
    const publicUrl = `${storageBase}/v0/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(objectPath)}?alt=media${tokenParam}`;
    return { ok: true, url: publicUrl, fileFormat: formatLabel };
  }

  // Prototype mode: store data URL locally so non-devs can preview immediately
  const dataUrl = await readFileAsDataUrl(file);
  return { ok: true, url: dataUrl, fileFormat: formatLabel };
}

export async function uploadPublicSupporterAsset(
  file: File,
  folder: 'logos' | 'photos'
): Promise<{ ok: true; url: string; fileFormat: string } | { ok: false; error: string }> {
  const check = validateUploadFile(file);
  if (!check.ok) return check;
  if (check.kind !== 'image') {
    return {
      ok: false,
      error: 'Please upload an image file (PNG, JPG, WebP, or SVG).',
    };
  }

  const formatLabel =
    file.type === 'image/svg+xml'
      ? 'SVG'
      : file.type === 'image/png'
        ? 'PNG'
        : file.type === 'image/jpeg'
          ? 'JPG'
          : 'WEBP';

  const bucket = getStorageBucket();
  if (bucket) {
    const rand = Math.random().toString(36).slice(2, 8);
    const objectPath = `submissions/${folder}/${Date.now()}-${rand}-${sanitizeFileName(file.name)}`;
    const uploadUrl = `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o?uploadType=media&name=${encodeURIComponent(objectPath)}`;
    const res = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        'Content-Type': file.type,
      },
      body: file,
    });
    if (!res.ok) {
      return { ok: false, error: `Upload failed (${res.status}). Please try again or paste an image URL.` };
    }
    const meta = (await res.json()) as { downloadTokens?: string };
    const tokenParam = meta.downloadTokens ? `&token=${encodeURIComponent(meta.downloadTokens)}` : '';
    const publicUrl = `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(objectPath)}?alt=media${tokenParam}`;
    return { ok: true, url: publicUrl, fileFormat: formatLabel };
  }

  const dataUrl = await readFileAsDataUrl(file);
  return { ok: true, url: dataUrl, fileFormat: formatLabel };
}

export function extractManagedStorageObjectPath(rawUrl: string, bucket: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed || !bucket) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.hostname !== 'firebasestorage.googleapis.com') {
    return null;
  }
  const match = parsed.pathname.match(/^\/v0\/b\/([^/]+)\/o\/(.+)$/);
  if (!match) return null;
  let urlBucket: string;
  let objectPath: string;
  try {
    urlBucket = decodeURIComponent(match[1]);
    objectPath = decodeURIComponent(match[2]);
  } catch {
    return null;
  }
  if (urlBucket !== bucket) return null;
  if (!/^(cms\/(logos|photos|resources|media-releases)|submissions\/(logos|photos))\/[^/]+$/.test(objectPath)) {
    return null;
  }
  return objectPath;
}

export async function deleteStorageAssetByUrl(
  rawUrl: string | undefined,
  session: AdminSession | null
): Promise<boolean> {
  if (!rawUrl || session?.mode !== 'firebase' || !session.idToken) {
    return false;
  }
  const bucket = getStorageBucket();
  if (!bucket) return false;
  const objectPath = extractManagedStorageObjectPath(rawUrl, bucket);
  if (!objectPath) return false;

  const deleteUrl = `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(objectPath)}`;
  try {
    const res = await fetch(deleteUrl, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${session.idToken}`,
      },
    });
    return res.ok || res.status === 404;
  } catch {
    return false;
  }
}

type VideoRef =
  | { provider: 'youtube'; id: string }
  | { provider: 'vimeo'; id: string };

function extractVideoRef(rawUrl: string): VideoRef | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

  if (host === 'youtu.be') {
    const id = parsed.pathname.split('/').filter(Boolean)[0];
    return id ? { provider: 'youtube', id } : null;
  }

  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    if (parsed.pathname.startsWith('/embed/')) {
      const id = parsed.pathname.split('/')[2];
      return id ? { provider: 'youtube', id } : null;
    }
    if (parsed.pathname === '/watch') {
      const id = parsed.searchParams.get('v');
      return id ? { provider: 'youtube', id } : null;
    }
    if (parsed.pathname.startsWith('/shorts/')) {
      const id = parsed.pathname.split('/')[2];
      return id ? { provider: 'youtube', id } : null;
    }
  }

  if (host === 'vimeo.com') {
    const id = parsed.pathname.split('/').filter(Boolean)[0];
    return id && /^\d+$/.test(id) ? { provider: 'vimeo', id } : null;
  }

  if (host === 'player.vimeo.com' && parsed.pathname.startsWith('/video/')) {
    const id = parsed.pathname.split('/')[2];
    return id && /^\d+$/.test(id) ? { provider: 'vimeo', id } : null;
  }

  return null;
}

/**
 * Converts standard YouTube or Vimeo links into safe HTTPS embed URLs.
 * Returns null for unsupported or unsafe URLs.
 */
export function toEmbedVideoUrl(rawUrl: string): string | null {
  const ref = extractVideoRef(rawUrl);
  if (!ref) return null;
  if (ref.provider === 'youtube') {
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(ref.id)}?rel=0`;
  }
  return `https://player.vimeo.com/video/${ref.id}`;
}

/**
 * Returns true when a supported video URL is a vertical/portrait format
 * (currently YouTube Shorts `/shorts/<id>`).
 */
export function isPortraitVideoUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return false;
  }
  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    if (parsed.pathname.startsWith('/shorts/')) {
      return Boolean(parsed.pathname.split('/')[2]);
    }
  }
  return false;
}

/**
 * Derives a preview thumbnail image URL from a YouTube or Vimeo video URL.
 * Returns null for unsupported or unsafe URLs.
 */
export function getVideoThumbnailUrl(rawUrl: string): string | null {
  const ref = extractVideoRef(rawUrl);
  if (!ref) return null;
  if (ref.provider === 'youtube') {
    return `https://img.youtube.com/vi/${encodeURIComponent(ref.id)}/hqdefault.jpg`;
  }
  return `https://vumbnail.com/${ref.id}.jpg`;
}

export function isSafeImageSrc(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/images/')) {
    return true;
  }
  if (/^data:image\/(png|jpeg|webp|svg\+xml);base64,/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
