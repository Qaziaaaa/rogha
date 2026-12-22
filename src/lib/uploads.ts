import {getAdminToken} from './api';

const MAX_DIMENSION = 1400;
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read that image file.'));
    img.src = dataUrl;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

async function prepareImageDataUrl(file: File): Promise<string> {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Please choose a JPG, PNG, or WebP photo.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  const longest = Math.max(img.naturalWidth, img.naturalHeight);
  const shouldResize = longest > MAX_DIMENSION || file.size > 900 * 1024;

  if (!shouldResize) {
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error('Image must be smaller than 3 MB.');
    }
    return rawDataUrl;
  }

  const scale = longest > MAX_DIMENSION ? MAX_DIMENSION / longest : 1;
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return rawDataUrl;
  ctx.drawImage(img, 0, 0, width, height);

  return canvas.toDataURL('image/jpeg', 0.82);
}

/**
 * Admin upload for event covers and gallery photos (publicly served under /uploads/).
 */
export async function uploadOrganizerImage(file: File): Promise<string> {
  const token = getAdminToken();
  if (!token) {
    throw new Error('Please sign in first to upload photos.');
  }
  const dataUrl = await prepareImageDataUrl(file);

  const response = await fetch('/api/admin/uploads', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({dataUrl}),
  });

  const payload = (await response.json().catch(() => ({}))) as {url?: string; error?: string};
  if (!response.ok || !payload.url) {
    throw new Error(payload.error || 'Upload failed. Please try another photo.');
  }
  return payload.url;
}

/**
 * Guest payment screenshot upload (stored privately outside public/).
 * Returns { file, previewDataUrl } so the user sees an instant preview while
 * the server keeps the actual screenshot private to signed-in admins only.
 */
export async function uploadPaymentScreenshot(
  file: File
): Promise<{file: string; previewDataUrl: string}> {
  const dataUrl = await prepareImageDataUrl(file);

  const response = await fetch('/api/uploads/screenshot', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({dataUrl}),
  });

  const payload = (await response.json().catch(() => ({}))) as {file?: string; error?: string};
  if (!response.ok || !payload.file) {
    throw new Error(payload.error || 'Could not upload screenshot.');
  }
  return {file: payload.file, previewDataUrl: dataUrl};
}

export function cleanTitleFromFilename(name: string): string {
  return name
    .replace(/\.[^/.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .slice(0, 80);
}
