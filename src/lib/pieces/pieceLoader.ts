import { isFairyCell, parseCellCode } from '@/lib/chess/boardCells';
import { fairyLetterSVG, parseNamedCell } from '@/lib/chess/fairyCells';
import { FAIRY_DIR } from '@/lib/chess/fairyPieces';
import { logger } from '@/lib/platform/logger';
import {
  compositionSymbolSVG,
  isCompositionSymbol
} from '@/lib/popeye/compositionSymbols';

import { pieceSrc } from './pieceSources';
import { buildPieceVector, fetchPieceSvgText } from './pieceSvg';

function evictOldest(cache: Map<string, unknown>, maxSize: number): void {
  while (cache.size > maxSize) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) break;
    cache.delete(oldestKey);
  }
}

const MAX_CACHED_IMAGES = 216;
const pieceCache = new Map<string, HTMLImageElement>();

export function piecePath(style: string, piece: string): string {
  const named = parseNamedCell(piece);
  if (named) {
    if (named.definition.glyph)
      return piecePath(style, named.color + named.definition.glyph);
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(fairyLetterSVG(named.color, named.walk))}`;
  }
  const code = parseCellCode(piece);
  if (code && isCompositionSymbol(code.type))
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(compositionSymbolSVG(code.type, code.color, code.rotation))}`;
  return isFairyCell(piece)
    ? `/${FAIRY_DIR}/${style}/${piece}.svg`
    : `/piece/${style}/${piece}.svg`;
}

const pendingImages = new Map<
  string,
  {
    image: HTMLImageElement;
    ready: Promise<HTMLImageElement | undefined>;
  }
>();

function loadPiece(style: string, piece: string) {
  // Letter artwork is style-independent; glyph aliases share their source too.
  const source = piecePath(style, piece);
  const cached = pieceCache.get(source);
  if (cached) return { image: cached, ready: Promise.resolve(cached) };
  const pending = pendingImages.get(source);
  if (pending) return pending;

  const image = new Image();
  const ready = new Promise<HTMLImageElement | undefined>((resolve) => {
    const finish = (loaded: boolean) => {
      image.onload = image.onerror = null;
      pendingImages.delete(source);
      if (loaded) {
        pieceCache.set(source, image);
        evictOldest(pieceCache, MAX_CACHED_IMAGES);
      } else
        logger.error(`Failed to load piece image: ${piece} for style ${style}`);
      resolve(loaded ? image : undefined);
    };
    image.onload = () => finish(true);
    image.onerror = () => finish(false);
    const src = pieceSrc(source);
    if (src.startsWith('data:')) {
      image.src = src;
    } else {
      void fetchPieceSvgText(src)
        .then((svg) => {
          if (!svg || !buildPieceVector(svg)) {
            finish(false);
            return;
          }
          // Keep the vector source with the image, independent of cache eviction.
          image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
        })
        .catch(() => finish(false));
    }
  });
  const entry = { image, ready };
  pendingImages.set(source, entry);
  return entry;
}

export async function preloadPieceStyle(
  style: string,
  pieceMap: Record<string, string>,
  signal?: AbortSignal
): Promise<Record<string, HTMLImageElement>> {
  const result: Record<string, HTMLImageElement> = {};
  await Promise.all(
    Object.entries(pieceMap).map(async ([piece, source]) => {
      if (signal?.aborted) return;
      const image = await loadPiece(style, source || piece).ready;
      if (signal?.aborted) return;
      if (image) result[piece] = image;
    })
  );
  return result;
}

const EXPORT_LOAD_ROUNDS = 2;

export async function loadExportPieces(
  style: string,
  pieceMap: Record<string, string>
): Promise<Record<string, HTMLImageElement>> {
  let images: Record<string, HTMLImageElement> = {};
  for (let round = 0; round < EXPORT_LOAD_ROUNDS; round++) {
    const missing = Object.fromEntries(
      Object.entries(pieceMap).filter(([piece]) => !images[piece])
    );
    if (Object.keys(missing).length === 0) break;
    images = { ...images, ...(await preloadPieceStyle(style, missing)) };
  }
  return images;
}

export function getCachedPieceStyle(
  style: string,
  pieceMap: Record<string, string>
): Record<string, HTMLImageElement> {
  const result: Record<string, HTMLImageElement> = {};
  for (const [piece, source] of Object.entries(pieceMap)) {
    const img = pieceCache.get(piecePath(style, source || piece));
    if (img) result[piece] = img;
  }
  return result;
}

export function getDisplayablePieceStyle(
  style: string,
  pieceMap: Record<string, string>
): Record<string, HTMLImageElement> {
  const result: Record<string, HTMLImageElement> = {};
  for (const [piece, source] of Object.entries(pieceMap)) {
    const { image } = loadPiece(style, source || piece);
    if (image.src) result[piece] = image;
  }
  return result;
}
