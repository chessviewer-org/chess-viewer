import {
  inlinedPieceSources,
  inlinePieceSources
} from '@/lib/pieces/pieceSources';
import { fetchPieceSvgText } from '@/lib/pieces/pieceSvg';

const PIECE_IMAGE = /^\/(?:fairy)?piece\//;
const SVG_DATA_URI = 'data:image/svg+xml;charset=utf-8,';
const PIECE_SOURCES_ID = 'cv-piece-sources';

const observedPieceSvgs = new Map<string, string>();

export function cachePieceSvg(url: string) {
  const { origin, pathname } = new URL(url);
  if (
    origin !== window.location.origin ||
    !PIECE_IMAGE.test(pathname) ||
    observedPieceSvgs.has(pathname)
  )
    return;
  observedPieceSvgs.set(pathname, '');
  fetchPieceSvgText(url)
    .then((svg) => {
      if (svg)
        observedPieceSvgs.set(pathname, SVG_DATA_URI + encodeURIComponent(svg));
      else observedPieceSvgs.delete(pathname);
    })
    .catch(() => observedPieceSvgs.delete(pathname));
}

function knownPieceSources(): Map<string, string> {
  const sources = new Map(inlinedPieceSources());
  for (const [path, uri] of observedPieceSvgs) if (uri) sources.set(path, uri);
  return sources;
}

export function inlinePieceImages(clone: HTMLElement): Record<string, string> {
  const sources = knownPieceSources();
  const pathsByUri = new Map([...sources].map(([path, uri]) => [uri, path]));
  const used: Record<string, string> = {};
  for (const img of clone.querySelectorAll('img')) {
    const src = img.getAttribute('src');
    if (!src) continue;
    const path = src.startsWith('data:')
      ? pathsByUri.get(src)
      : new URL(src, window.location.href).pathname;
    const uri = path && sources.get(path);
    if (!path || !uri) continue;
    used[path] = uri;
    img.setAttribute('src', uri);
  }
  for (const element of clone.querySelectorAll('[data-piece-sources]'))
    for (const path of (element.getAttribute('data-piece-sources') ?? '').split(
      ' '
    )) {
      const uri = sources.get(path);
      if (uri) used[path] = uri;
    }
  return used;
}

function parsePieceSources(
  json: string | null | undefined
): [string, string][] {
  try {
    const { pieces } = JSON.parse(json ?? '{}') as { pieces?: unknown };
    if (typeof pieces !== 'object' || pieces === null) return [];
    return Object.entries(pieces).filter(
      (entry): entry is [string, string] =>
        PIECE_IMAGE.test(entry[0]) &&
        typeof entry[1] === 'string' &&
        entry[1].startsWith(SVG_DATA_URI)
    );
  } catch {
    return [];
  }
}

export function inlineDocumentPieces() {
  inlinePieceSources(
    parsePieceSources(document.getElementById(PIECE_SOURCES_ID)?.textContent)
  );
}
