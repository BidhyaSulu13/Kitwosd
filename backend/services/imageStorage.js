import { randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BACKEND_DIR = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.resolve(BACKEND_DIR, '../uploads');
const MAX_IMAGE_BYTES = 50 * 1024 * 1024;
const IMAGE_TYPES = new Map([
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
  ['image/avif', 'avif'],
  ['application/pdf', 'pdf'],
]);

async function saveDataImage(value) {
  const match = value.match(/^data:((?:image\/[a-z0-9.+-]+)|application\/pdf);base64,([a-z0-9+/=\r\n]+)$/i);
  if (!match) throw Object.assign(new Error('The uploaded file format is invalid.'), { status: 415 });
  const [, mimeType, encoded] = match;
  const extension = IMAGE_TYPES.get(mimeType.toLowerCase());
  if (!extension) throw Object.assign(new Error('Use a PNG, JPG, WebP, GIF, AVIF, or PDF file.'), { status: 415 });

  const image = Buffer.from(encoded, 'base64');
  if (!image.length || image.length > MAX_IMAGE_BYTES) {
    throw Object.assign(new Error('Each uploaded file must be 50 MB or smaller.'), { status: 413 });
  }

  await mkdir(UPLOADS_DIR, { recursive: true });
  const filename = `${Date.now()}-${randomBytes(12).toString('hex')}.${extension}`;
  await writeFile(path.join(UPLOADS_DIR, filename), image, { flag: 'wx', mode: 0o600 });
  return `/api/uploads/${filename}`;
}

const IMAGE_KEY_RE = /(image|img|cover|src|avatar|photo|banner|logo|thumbnail)/i;

async function saveRemoteImage(urlString) {
  let parsed;
  try {
    parsed = new URL(urlString);
  } catch {
    return urlString;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return urlString;
  // Already hosted on our own domain — normalize to relative /api/uploads/ path
  if (/^(?:www\.|backend\.)?kitwosd\.com$/i.test(parsed.hostname) || parsed.hostname === 'localhost') {
    if (parsed.pathname.startsWith('/api/uploads/')) return parsed.pathname;
    return urlString;
  }
  try {
    const response = await fetch(parsed.toString(), {
      signal: AbortSignal.timeout(10000),
      headers: { Accept: 'image/*' },
    });
    if (!response.ok) return urlString;
    const rawType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const extension = IMAGE_TYPES.get(rawType);
    if (!extension || extension === 'pdf') return urlString;
    const buffer = Buffer.from(await response.arrayBuffer());
    if (!buffer.length || buffer.length > MAX_IMAGE_BYTES) return urlString;
    await mkdir(UPLOADS_DIR, { recursive: true });
    const filename = `${Date.now()}-${randomBytes(12).toString('hex')}.${extension}`;
    await writeFile(path.join(UPLOADS_DIR, filename), buffer, { flag: 'wx', mode: 0o600 });
    return `/api/uploads/${filename}`;
  } catch {
    return urlString;
  }
}

export async function persistUploadedImages(value, keyHint = '') {
  if (typeof value === 'string') {
    if (value.startsWith('data:image/') || value.startsWith('data:application/pdf')) {
      return saveDataImage(value);
    }
    if (IMAGE_KEY_RE.test(keyHint) && /^https?:\/\//i.test(value.trim())) {
      return saveRemoteImage(value.trim());
    }
    return value;
  }
  if (Array.isArray(value)) {
    const entries = await Promise.all(value.map((entry) => persistUploadedImages(entry, keyHint)));
    return entries;
  }
  if (value && typeof value === 'object') {
    const entries = await Promise.all(
      Object.entries(value).map(async ([key, entry]) => [key, await persistUploadedImages(entry, key)]),
    );
    return Object.fromEntries(entries);
  }
  return value;
}

export async function readUploadedImage(filename) {
  if (!/^\d+-[a-f0-9]{24}\.(png|jpg|webp|gif|avif|pdf)$/.test(filename)) return null;
  try {
    return await readFile(path.join(UPLOADS_DIR, filename));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

export function uploadedImageType(filename) {
  const extension = path.extname(filename).slice(1);
  return ({ png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', pdf: 'application/pdf' })[extension] || 'application/octet-stream';
}
