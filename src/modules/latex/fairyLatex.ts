import {
  fairyDiagramPieces as diagramPiecesWith,
  generatePositionLatex as positionLatexWith,
  type LatexDocumentConfig
} from 'problemist/latex';

import { rememberedStandIns } from '@/lib/pieces/standInGlyphs';

export function fairyDiagramPieces(fen: string): string {
  return diagramPiecesWith(fen, rememberedStandIns);
}

export function generatePositionLatex(config: LatexDocumentConfig): string {
  return positionLatexWith(config, rememberedStandIns);
}
