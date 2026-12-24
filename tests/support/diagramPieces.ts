import { fairyDiagramPieces } from 'problemist/latex';

import { rememberedStandIns } from '@/lib/pieces/standInGlyphs';

export function diagramPieces(fen: string): string {
  return fairyDiagramPieces(fen, rememberedStandIns);
}
