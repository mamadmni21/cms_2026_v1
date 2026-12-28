import { WMS_LIMITS } from '../types/wms';

export interface EncodedAsset {
  fileName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf' | 'text/plain';
  dataUrl: string;
  sizeBytes: number;
}

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image.'));
    img.src = src;
  });

/**
 * Resizes and compresses an uploaded image so it stores cleanly inside
 * Firestore's bounded asset documents (<= 240 KB).
 */
export async function compressImageForFirestore(
  file: File,
  maxBytes: number = WMS_LIMITS.ASSET_MAX_BYTES,
  maxDimension = 640
): Promise<EncodedAsset> {
  const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedImageTypes.includes(file.type)) {
    throw new Error('Only JPG, PNG, or WebP images are supported.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;
  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas compression unavailable in this browser.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  let quality = 0.78;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length > maxBytes && quality > 0.32) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  if (dataUrl.length > maxBytes) {
    // One more downscale pass
    canvas.width = Math.max(120, Math.round(canvas.width * 0.65));
    canvas.height = Math.max(120, Math.round(canvas.height * 0.65));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    dataUrl = canvas.toDataURL('image/jpeg', 0.6);
  }

  if (dataUrl.length > maxBytes) {
    throw new Error('Image is still too large after compression. Please choose a smaller photo.');
  }

  return {
    fileName: file.name.slice(0, 140),
    mimeType: 'image/jpeg',
    dataUrl,
    sizeBytes: dataUrl.length,
  };
}

/**
 * Encodes a supporting document (image, PDF, or TXT) for Firestore request attachments.
 */
export async function encodeFileForFirestore(file: File): Promise<EncodedAsset> {
  if (file.type.startsWith('image/')) {
    return compressImageForFirestore(file, WMS_LIMITS.ASSET_MAX_BYTES, 720);
  }

  const allowedDocs = ['application/pdf', 'text/plain'] as const;
  if (!allowedDocs.includes(file.type as (typeof allowedDocs)[number])) {
    throw new Error('Supported files: JPG, PNG, WebP, PDF, or TXT.');
  }

  if (file.size > 165000) {
    throw new Error('Document files must be 165 KB or smaller to fit in Firestore.');
  }

  const dataUrl = await readFileAsDataUrl(file);
  if (dataUrl.length > WMS_LIMITS.ASSET_MAX_BYTES) {
    throw new Error('Encoded file exceeds the 240 KB Firestore attachment limit.');
  }

  return {
    fileName: file.name.slice(0, 140),
    mimeType: file.type as 'application/pdf' | 'text/plain',
    dataUrl,
    sizeBytes: dataUrl.length,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
