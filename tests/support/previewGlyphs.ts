import { readFileSync } from 'node:fs';

import {
  PREVIEW_PIECE_KEYS,
  type PreviewGlyphs,
  previewGlyphs
} from '@/pages/LatexPage/utils/previewPieces';

export function pieceSetGlyphs(set: string): PreviewGlyphs {
  const glyphs = previewGlyphs(
    Object.fromEntries(
      PREVIEW_PIECE_KEYS.map((key) => [
        key,
        readFileSync(
          new URL(`../../public/piece/${set}/${key}.svg`, import.meta.url),
          'utf8'
        )
      ])
    )
  );
  if (!glyphs) throw new Error(`${set} artwork is not a usable piece set`);
  return glyphs;
}
