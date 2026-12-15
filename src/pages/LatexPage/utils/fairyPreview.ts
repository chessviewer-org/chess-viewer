import {
  boardOutlineWidth,
  type DiagramOptions,
  EMPTY_FEN,
  generateDiagram
} from '@chessviewer-org/chess-viewer';

import { cellToFenPiece, parseCellCode } from '@/shared/utils/boardCells';
import {
  compositionSymbolSVG,
  isCompositionSymbol
} from '@/shared/utils/compositionSymbols';
import { fairyLetterSVG, parseNamedCell } from '@/shared/utils/fairyCells';
import { isFairyFEN, parseFEN } from '@/shared/utils/fenParser';
import { standInBoard } from '@/shared/utils/standInGlyphs';

import { type PreviewGlyphs, withPreviewPieces } from './previewPieces';

export function generatePositionPreview(
  options: DiagramOptions,
  glyphs: PreviewGlyphs
): string {
  const size = options.size ?? 400;
  if (!isFairyFEN(options.fen))
    return withPreviewPieces(generateDiagram(options), size, glyphs);
  const board = standInBoard(parseFEN(options.fen));
  const square = size / 8;
  const inset = boardOutlineWidth(size);
  const background = generateDiagram({
    ...options,
    fen: EMPTY_FEN,
    showCoords: false,
    showFrame: false
  });
  const glyph = (piece: string) => glyphs.pieces.get(piece) ?? '';
  const pieces: string[] = [];
  board.forEach((rank, row) =>
    rank.forEach((cell, col) => {
      if (!cell) return;
      const code = parseCellCode(cell);
      const id = `cv-neutral-${row}-${col}`;
      const named = parseNamedCell(cell);
      const content =
        code && isCompositionSymbol(code.type)
          ? compositionSymbolSVG(code.type, code.color)
              .replace(/^<svg[^>]*>/, '')
              .replace(/<\/svg>$/, '')
              .replaceAll('symbol-fill', `symbol-fill-${row}-${col}`)
          : named && !named.definition.glyph
            ? fairyLetterSVG(named.color, named.walk)
                .replace(/^<svg[^>]*>/, '')
                .replace(/<\/svg>$/, '')
                .replaceAll('neutral-letter', `neutral-letter-${row}-${col}`)
            : code?.color === 'n'
              ? `<defs><clipPath id="${id}-w"><rect width="22.5" height="45"/></clipPath><clipPath id="${id}-b"><rect x="22.5" width="22.5" height="45"/></clipPath></defs><g clip-path="url(#${id}-w)">${glyph(code.type)}</g><g clip-path="url(#${id}-b)">${glyph(code.type.toLowerCase())}</g>`
              : glyph(cellToFenPiece(cell));
      const displayRow = options.flipped ? 7 - row : row;
      const displayCol = options.flipped ? 7 - col : col;
      const rotated = code?.rotation
        ? `<g transform="rotate(${code.rotation} 22.5 22.5)">${content}</g>`
        : content;
      const hatched =
        options.squarePattern === 'hatched' && (row + col) % 2 === 1;
      pieces.push(
        `<svg x="${inset + displayCol * square}" y="${inset + displayRow * square}" width="${square}" height="${square}" viewBox="0 0 45 45">${hatched ? `<g class="cv-halo">${rotated}</g>` : ''}${rotated}</svg>`
      );
    })
  );
  return withPreviewPieces(
    background.replace(/<\/svg>$/, `${pieces.join('')}</svg>`),
    size,
    glyphs
  );
}
