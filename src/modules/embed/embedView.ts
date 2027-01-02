import { getDisplayCoordinates } from 'problemist';
import { describeBoardPosition, isFairyFEN, parseFEN } from 'problemist/fairy';
import { standInBoard } from 'problemist/latex';

import { DARK_SQUARES_PATH } from '@/lib/chess/darkSquares';
import { getPieceKey } from '@/lib/pieces/pieceArtwork';
import { piecePath } from '@/lib/pieces/piecePath';

import type { EmbedBoard } from './embedAddress';

const SVG = 'http://www.w3.org/2000/svg';

function shape(name: string, attributes: Record<string, string | number>) {
  const element = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes))
    element.setAttribute(key, String(value));
  return element;
}

export function boardView(board: EmbedBoard): HTMLAnchorElement {
  const { fen, flipped, light, dark, pieces, shapes } = board;
  const position = parseFEN(fen);
  const svg = shape('svg', {
    viewBox: '0 0 8 8',
    role: 'img',
    'aria-label': describeBoardPosition(position, flipped)
  });
  svg.append(
    shape('rect', { width: 8, height: 8, fill: light }),
    shape('path', {
      d: DARK_SQUARES_PATH,
      fill: dark,
      'shape-rendering': 'crispEdges'
    })
  );
  for (const [row, rank] of standInBoard(position, shapes).entries())
    for (const [col, piece] of rank.entries()) {
      const key = getPieceKey(piece);
      if (!key) continue;
      const [y, x] = getDisplayCoordinates(row, col, flipped);
      svg.append(
        shape('image', {
          href: piecePath(pieces, key),
          x,
          y,
          width: 1,
          height: 1
        })
      );
    }

  const link = document.createElement('a');
  link.href = `${isFairyFEN(fen) ? '/fairy-chess' : '/'}#position=${encodeURIComponent(fen)}`;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.title = 'Open in ChessViewer';
  link.append(svg);
  return link;
}

export function problemView(problem: string): HTMLParagraphElement {
  const message = document.createElement('p');
  message.setAttribute('role', 'alert');
  message.textContent = `This board cannot be shown. ${problem}`;
  return message;
}
