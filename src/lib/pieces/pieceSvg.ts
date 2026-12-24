import { logger } from '@/lib/platform/logger';
import { createWeightedCache } from '@/lib/utils/weightedCache';

import { buildPieceVector } from './pieceVector';

const MAX_SVG_TEXT_CACHE = 216;
const MAX_SVG_TEXT_CHARS = 1024 * 1024;
const svgTextCache = createWeightedCache<string>(
  MAX_SVG_TEXT_CACHE,
  MAX_SVG_TEXT_CHARS,
  (text) => text.length
);
const pendingSvgText = new Map<string, Promise<string | null>>();

export async function fetchPieceSvgText(src: string): Promise<string | null> {
  if (/^data:image\/svg\+xml(?:;[^,]*)?,/i.test(src)) {
    const comma = src.indexOf(',');
    try {
      return src.slice(0, comma).includes(';base64')
        ? atob(src.slice(comma + 1))
        : decodeURIComponent(src.slice(comma + 1));
    } catch {
      return null;
    }
  }
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(src, globalThis.location?.href);
  } catch {
    return null;
  }
  if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
    return null;
  }
  const url = parsedUrl.href;
  const lowerSrc = url.toLowerCase();
  if (!lowerSrc.endsWith('.svg') && !lowerSrc.includes('image/svg+xml')) {
    return null;
  }
  const cached = svgTextCache.get(url);
  if (cached !== undefined) return cached;
  const pending = pendingSvgText.get(url);
  if (pending) return pending;

  const request = fetchSvgText(url);
  pendingSvgText.set(url, request);
  try {
    const text = await request;
    if (text !== null && buildPieceVector(text)) svgTextCache.set(url, text);
    return text;
  } finally {
    pendingSvgText.delete(url);
  }
}

const SVG_FETCH_TIMEOUTS_MS = [3000, 6000, 12000] as const;
const SVG_FETCH_RETRY_DELAY_MS = 250;

type SvgFetchResult =
  | { kind: 'text'; text: string }
  | { kind: 'retry' }
  | { kind: 'missing' };

async function fetchSvgTextOnce(
  src: string,
  timeoutMs: number
): Promise<SvgFetchResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(src, {
      cache: 'force-cache',
      signal: controller.signal
    });
    if (response.ok) return { kind: 'text', text: await response.text() };
    return { kind: response.status >= 500 ? 'retry' : 'missing' };
  } catch {
    return { kind: 'retry' };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchSvgText(src: string): Promise<string | null> {
  for (const [attempt, timeoutMs] of SVG_FETCH_TIMEOUTS_MS.entries()) {
    if (attempt > 0)
      await new Promise((resolve) =>
        setTimeout(resolve, SVG_FETCH_RETRY_DELAY_MS * attempt)
      );
    const result = await fetchSvgTextOnce(src, timeoutMs);
    if (result.kind === 'text') return result.text;
    if (result.kind === 'missing') return null;
  }
  logger.warn('SVG export: piece artwork could not be fetched:', src);
  return null;
}
