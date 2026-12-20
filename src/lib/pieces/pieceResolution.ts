import { logger } from '@/lib/platform/logger';

import { buildPieceVector, fetchPieceSvgText } from './pieceSvg';

export function intrinsicPxOf(svgText: string): number {
  const rootMatch = /<svg([^>]*)>/i.exec(svgText);
  if (!rootMatch) return 0;
  const rootAttrs = rootMatch[1] ?? '';
  let maxPx = 0;
  const re = /\b(?:width|height)\s*=\s*"([0-9.]+)\s*(px|mm|cm|pt)?"/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(rootAttrs))) {
    const value = parseFloat(match[1] ?? '');
    if (!Number.isFinite(value)) continue;
    const unit = (match[2] ?? 'px').toLowerCase();
    let px = value;
    if (unit === 'mm') px = (value / 25.4) * 96;
    else if (unit === 'cm') px = (value / 2.54) * 96;
    else if (unit === 'pt') px = (value / 72) * 96;
    maxPx = Math.max(maxPx, px);
  }
  return Math.round(maxPx);
}

export function resizePieceSvg(svgText: string, targetPx: number): string {
  if (!/viewBox\s*=\s*"/i.test(svgText)) {
    const vector = buildPieceVector(svgText);
    if (!vector) return svgText;
    svgText = svgText.replace(/<svg\b/i, `<svg viewBox="${vector.viewBox}"`);
  }

  const size = String(Math.round(targetPx));
  const resized = svgText.replace(/<svg([^>]*?)>/i, (_match, attrs: string) => {
    let next = attrs;
    next = next.replace(/\s+width\s*=\s*"[^"]*"/i, ` width="${size}"`);
    next = next.replace(/\s+height\s*=\s*"[^"]*"/i, ` height="${size}"`);
    if (!/\swidth\s*=/.test(next)) next += ` width="${size}"`;
    if (!/\sheight\s*=/.test(next)) next += ` height="${size}"`;
    return `<svg${next}>`;
  });
  return resized === svgText ? svgText : resized;
}

const MAX_HIRES_CACHE = 48;
const MAX_HIRES_CACHE_PIXELS = 16 * 1024 * 1024;
const hiResPieceCache = new Map<string, HTMLImageElement>();
const pendingHiResPieces = new Map<string, Promise<HTMLImageElement>>();
let hiResCachePixels = 0;

export async function ensurePieceResolution(
  img: HTMLImageElement,
  targetPx: number
): Promise<HTMLImageElement> {
  if (!img || !Number.isFinite(targetPx) || targetPx <= 0) return img;
  if (img.naturalWidth >= targetPx && img.naturalHeight >= targetPx) {
    return img;
  }
  const src = img.currentSrc || img.src || '';
  if (!src || src.startsWith('blob:')) return img;

  const size = Math.max(1, Math.ceil(targetPx));
  const cacheKey = `${src}|${size}`;
  const cached = hiResPieceCache.get(cacheKey);
  if (cached && cached.complete && cached.naturalWidth > 0) return cached;
  const pending = pendingHiResPieces.get(cacheKey);
  if (pending) return pending;

  const request = upgradePieceResolution(img, src, size);
  pendingHiResPieces.set(cacheKey, request);
  try {
    const upgraded = await request;
    if (upgraded !== img) {
      const pixels = upgraded.naturalWidth * upgraded.naturalHeight;
      if (pixels <= MAX_HIRES_CACHE_PIXELS) {
        hiResPieceCache.set(cacheKey, upgraded);
        hiResCachePixels += pixels;
        while (
          hiResPieceCache.size > MAX_HIRES_CACHE ||
          hiResCachePixels > MAX_HIRES_CACHE_PIXELS
        ) {
          const oldestKey = hiResPieceCache.keys().next().value;
          if (oldestKey === undefined) break;
          const oldest = hiResPieceCache.get(oldestKey)!;
          hiResCachePixels -= oldest.naturalWidth * oldest.naturalHeight;
          hiResPieceCache.delete(oldestKey);
        }
      }
    }
    return upgraded;
  } finally {
    pendingHiResPieces.delete(cacheKey);
  }
}

async function upgradePieceResolution(
  img: HTMLImageElement,
  src: string,
  size: number
): Promise<HTMLImageElement> {
  const svgText = await fetchPieceSvgText(src);
  if (!svgText) return img;
  const resized = resizePieceSvg(svgText, size);

  let url: string | undefined;
  try {
    const blob = new Blob([resized], { type: 'image/svg+xml;charset=utf-8' });
    url = URL.createObjectURL(blob);
    const objectUrl = url;
    const upgraded = await new Promise<HTMLImageElement>((resolve, reject) => {
      const next = new Image();
      const finish = (loaded: boolean) => {
        clearTimeout(timer);
        next.onload = next.onerror = null;
        if (loaded) resolve(next);
        else reject(new Error('Upgraded piece image failed to load'));
      };
      const timer = setTimeout(() => finish(false), 10000);
      next.onload = () => finish(true);
      next.onerror = () => finish(false);
      next.src = objectUrl;
    });
    return upgraded;
  } catch (err: unknown) {
    logger.warn('Export: failed to upgrade piece resolution:', err);
    return img;
  } finally {
    if (url !== undefined) URL.revokeObjectURL(url);
  }
}
