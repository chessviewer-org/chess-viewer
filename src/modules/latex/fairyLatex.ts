import {
  generatePositionLatex as positionLatexWith,
  type LatexDocumentConfig
} from 'problemist/latex';

import { rememberedStandIns } from '@/lib/pieces/standInGlyphs';

export function generatePositionLatex(config: LatexDocumentConfig): string {
  return positionLatexWith(config, rememberedStandIns);
}
