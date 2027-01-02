import {
  FAIRY_DIR,
  fairyLetterSVG,
  isFairyCell,
  parseCellCode,
  parseNamedCell
} from 'problemist/fairy';
import { compositionSymbolSVG, isCompositionSymbol } from 'problemist/popeye';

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
