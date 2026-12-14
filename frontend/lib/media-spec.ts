/**
 * What each image slot on the site expects, matching the photoshoot brief.
 * The admin checks an upload against its slot and warns (it never blocks):
 * wrong shape, too small, or a cut-out that has no transparent background.
 */
export interface MediaSpec {
  /** width / height */
  ratio: number;
  ratioLabel: string;
  minW: number;
  minH: number;
  /** cut-outs: the background must be transparent */
  transparent?: boolean;
  /** shown under the field */
  note: string;
}

export const MEDIA_SPECS = {
  model: { ratio: 2 / 5, ratioLabel: '2:5', minW: 1200, minH: 3000, transparent: true, note: 'Full body, head to feet, feet on the bottom edge. Transparent PNG/WebP, 2:5, at least 1200 × 3000.' },
  hanger: { ratio: 3 / 7, ratioLabel: '3:7', minW: 900, minH: 2100, transparent: true, note: 'Saree on the hanger, no model. Transparent PNG/WebP, 3:7, at least 900 × 2100.' },
  texture: { ratio: 1, ratioLabel: '1:1', minW: 1024, minH: 1024, note: 'Flat fabric, evenly lit, tiles without a seam. Square, at least 1024 × 1024.' },
  gallery: { ratio: 4 / 5, ratioLabel: '4:5', minW: 1600, minH: 2000, note: 'Portrait 4:5, at least 1600 × 2000: full drape, back and pallu, border, fabric, blouse.' },
  story: { ratio: 9 / 16, ratioLabel: '9:16', minW: 1080, minH: 1920, note: 'Vertical 9:16, at least 1080 × 1920. Video: MP4, 5–10 seconds.' },
  muse: { ratio: 3 / 4, ratioLabel: '3:4', minW: 1200, minH: 1600, note: 'Portrait 3:4 photo, at least 1200 × 1600; the main film can be 16:9.' },
} satisfies Record<string, MediaSpec>;

export type MediaSpecKey = keyof typeof MEDIA_SPECS;

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const RATIO_TOLERANCE = 0.06;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('unreadable'));
    };
    img.src = url;
  });
}

/** Share of edge pixels that are see-through, sampled on a small copy. */
function transparentEdgeShare(img: HTMLImageElement): number {
  const scale = Math.min(1, 240 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return 1;
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  let clear = 0;
  let total = 0;
  const at = (x: number, y: number) => {
    total += 1;
    if (data[(y * w + x) * 4 + 3] < 16) clear += 1;
  };
  for (let x = 0; x < w; x++) {
    at(x, 0);
    at(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    at(0, y);
    at(w - 1, y);
  }
  return total ? clear / total : 1;
}

/** Returns plain-language warnings; an empty list means the file fits the slot. */
export async function checkMedia(file: File, spec: MediaSpec): Promise<string[]> {
  const warnings: string[] = [];
  if (file.type.startsWith('video/')) return warnings;
  if (file.size > MAX_IMAGE_BYTES) warnings.push(`The file is ${(file.size / 1048576).toFixed(1)} MB; images are limited to 10 MB. Export it smaller.`);
  if (file.type === 'image/svg+xml') return warnings;

  let img: HTMLImageElement;
  try {
    img = await loadImage(file);
  } catch {
    return warnings;
  }
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  URL.revokeObjectURL(img.src);

  const ratio = w / h;
  if (Math.abs(ratio - spec.ratio) / spec.ratio > RATIO_TOLERANCE) {
    warnings.push(`It is ${w} × ${h}; this slot is ${spec.ratioLabel}, so it will be cropped or sit oddly. Crop it to ${spec.ratioLabel}.`);
  }
  if (w < spec.minW * 0.98 || h < spec.minH * 0.98) {
    warnings.push(`It is ${w} × ${h}, smaller than ${spec.minW} × ${spec.minH}; it may look soft on large screens.`);
  }
  if (spec.transparent) {
    if (file.type === 'image/jpeg') warnings.push('JPEG has no transparency. Remove the background and save as PNG or WebP.');
    else if (transparentEdgeShare(img) < 0.6) warnings.push('The background does not look transparent. Remove it so the figure sits on the card colour.');
  }
  return warnings;
}
