/**
 * Client-side photo compression for community questions.
 *
 * The backend has no object storage (Render free tier), so photos travel as
 * JPEG data URLs stored in the database. We resize on a canvas to keep them
 * small: a main image (longest side <= 1024px, quality ~0.7, under ~400 KB)
 * and a tiny thumbnail for the feed (<= 240px, under ~40 KB).
 */

export const MAX_IMAGE_BYTES = 400 * 1024;
export const MAX_THUMB_BYTES = 40 * 1024;

/** Decoded byte size of a base64 data URL. */
export function dataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(",");
  const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  const padding = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - padding;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode"));
    };
    img.src = url;
  });
}

function render(img: HTMLImageElement, maxSide: number, quality: number): string {
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  // White background so transparent PNGs don't turn black as JPEG.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}

/** Shrink until under `maxBytes`, stepping quality then size down. */
function renderUnder(
  img: HTMLImageElement,
  maxSide: number,
  quality: number,
  maxBytes: number,
): string | null {
  let side = maxSide;
  let q = quality;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const out = render(img, side, q);
    if (dataUrlBytes(out) <= maxBytes) return out;
    if (q > 0.45) q -= 0.1;
    else side = Math.round(side * 0.8);
  }
  return null;
}

export interface CompressedPhoto {
  image: string;
  thumb: string;
  bytes: number;
}

/**
 * Compress a picked photo. Throws Error("decode") if the file isn't a readable
 * image and Error("too-large") if it can't be squeezed under the limit.
 */
export async function compressPhoto(file: File): Promise<CompressedPhoto> {
  if (!file.type.startsWith("image/")) throw new Error("decode");
  const img = await loadImage(file);
  const image = renderUnder(img, 1024, 0.7, MAX_IMAGE_BYTES);
  const thumb = renderUnder(img, 240, 0.6, MAX_THUMB_BYTES);
  if (!image || !thumb) throw new Error("too-large");
  return { image, thumb, bytes: dataUrlBytes(image) };
}
