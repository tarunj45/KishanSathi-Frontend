/**
 * Client-side photo compression for marketplace listings.
 *
 * The backend has no file storage (Render free tier), so photos travel as
 * JPEG data URLs and are stored in a Text column with a ~400 KB cap. A phone
 * photo is often 3-8 MB, so we resize on a canvas to at most 1024 px on the
 * long side, encode at ~0.7 quality and step the quality down until it fits.
 * A 320 px thumbnail (≤ ~60 KB) is produced too, so browse cards stay light.
 */

const MAX_FULL_BYTES = 390 * 1024;
const MAX_THUMB_BYTES = 55 * 1024;

function dataUrlBytes(dataUrl: string): number {
  const b64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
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
      reject(new Error("unreadable"));
    };
    img.src = url;
  });
}

function encode(
  img: HTMLImageElement,
  maxDim: number,
  maxBytes: number,
  startQuality: number,
): string {
  let scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  let quality = startQuality;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    // White background so transparent PNGs don't turn black as JPEG.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const out = canvas.toDataURL("image/jpeg", quality);
    if (dataUrlBytes(out) <= maxBytes) return out;
    if (quality > 0.45) quality -= 0.1;
    else scale *= 0.8;
  }
  throw new Error("too large");
}

export interface CompressedPhoto {
  imageData: string;
  thumbData: string;
  bytes: number;
}

/** Resize + JPEG-encode a picked photo into a full image and a thumbnail. */
export async function compressPhoto(file: File): Promise<CompressedPhoto> {
  if (!file.type.startsWith("image/")) throw new Error("not an image");
  const img = await loadImage(file);
  const imageData = encode(img, 1024, MAX_FULL_BYTES, 0.7);
  const thumbData = encode(img, 320, MAX_THUMB_BYTES, 0.6);
  return { imageData, thumbData, bytes: dataUrlBytes(imageData) };
}
