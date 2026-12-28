import { useMemo } from 'react';

import { piecePath } from '@/lib/pieces/pieceLoader';
import { useBoardAppearance } from '@/modules/appearance/hooks/useBoardAppearance';
import { usePieceImages } from '@/modules/appearance/hooks/usePieceImages';
import {
  PREVIEW_PIECE_KEYS,
  type PreviewGlyphs,
  previewGlyphs
} from '@/views/latex/utils/previewPieces';

const SVG_DATA_URI = 'data:image/svg+xml;charset=utf-8,';
const glyphsByStyle = new Map<string, PreviewGlyphs>();

function svgText(src: string): string {
  return src.startsWith(SVG_DATA_URI)
    ? decodeURIComponent(src.slice(SVG_DATA_URI.length))
    : '';
}

export function usePreviewGlyphs(): {
  glyphs: PreviewGlyphs | null;
  sources: string;
} {
  const { pieceStyle } = useBoardAppearance();
  const { pieceImages } = usePieceImages(pieceStyle);
  const glyphs = useMemo(() => {
    const known = glyphsByStyle.get(pieceStyle);
    if (known) return known;
    const built = previewGlyphs(
      Object.fromEntries(
        Object.entries(pieceImages).map(([key, image]) => [
          key,
          svgText(image.src)
        ])
      )
    );
    if (built) glyphsByStyle.set(pieceStyle, built);
    return built;
  }, [pieceStyle, pieceImages]);
  const sources = useMemo(
    () => PREVIEW_PIECE_KEYS.map((key) => piecePath(pieceStyle, key)).join(' '),
    [pieceStyle]
  );
  return { glyphs, sources };
}
