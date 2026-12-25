import { logger } from '@/lib/platform/logger';
import { createWeightedCache } from '@/lib/utils/weightedCache';

import { fetchPieceSvgText } from './pieceSvg';
import { buildPieceVector } from './pieceVector';

export function resizePieceSvg(svgText: string, targetPx: number): string {
  if (!/viewBox\s*=\s*"/i.test(svgText)) {
    const vector = buildPieceVector(svgText);
    if (!vector) return svgText;
    svgText = svgText.replace(/<svg\b/i, `<svg viewBox="${vector.viewBox}"`);
  }

  const size = String(Math.round(targetPx));
  return svgText.replace(/<svg([^>]*?)>/i, (_match, attrs: string) => {
    let next = attrs;
    next = next.replace(/\s+width\s*=\s*"[^"]*"/i, ` width="${size}"`);
    next = next.replace(/\s+height\s*=\s*"[^"]*"/i, ` height="${size}"`);
    if (!/\swidth\s*=/.test(next)) next += ` width="${size}"`;
    if (!/\sheight\s*=/.test(next)) next += ` height="${size}"`;
    return `<svg${next}>`;
  });
}

const LOAD_TIMEOUT_MS = 10_000;
const MAX_HIRES_CACHE = 48;
const MAX_HIRES_CACHE_PIXELS = 16 * 1024 * 1024;
const hiResPieceCache = createWeightedCache<HTMLImageElement>(
  MAX_HIRES_CACHE,
  MAX_HIRES_CACHE_PIXELS,
  (image) => image.naturalWidth * image.naturalHeight
);
const pendingHiResPieces = new Map<string, Promise<HTMLImageElement>>();

export async function ensurePieceResolution(
  img: HTMLImageElement,
  targetPx: number
): Promise<HTMLImageElement> {
  if (!Number.isFinite(targetPx)) return img;
  if (img.naturalWidth >= targetPx && img.naturalHeight >= targetPx) {
    return img;
  }
  const src = img.currentSrc || img.src;

  const size = Math.ceil(targetPx);
  const cacheKey = `${src}|${size}`;
  const cached = hiResPieceCache.get(cacheKey);
  if (cached) return cached;
  const pending = pendingHiResPieces.get(cacheKey);
  if (pending) return pending;

  const request = upgradePieceResolution(img, src, size);
  pendingHiResPieces.set(cacheKey, request);
  try {
    const upgraded = await request;
    if (upgraded !== img) hiResPieceCache.set(cacheKey, upgraded);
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
  const url = URL.createObjectURL(
    new Blob([resizePieceSvg(svgText, size)], {
      type: 'image/svg+xml;charset=utf-8'
    })
  );
  try {
    return await loadImage(url);
  } catch (err: unknown) {
    logger.warn('Export: failed to upgrade piece resolution:', err);
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const finish = (loaded: boolean) => {
      clearTimeout(timer);
      image.onload = image.onerror = null;
      if (loaded) resolve(image);
      else reject(new Error('Upgraded piece image failed to load'));
    };
    const timer = setTimeout(() => finish(false), LOAD_TIMEOUT_MS);
    image.onload = () => finish(true);
    image.onerror = () => finish(false);
    image.src = url;
  });
}
