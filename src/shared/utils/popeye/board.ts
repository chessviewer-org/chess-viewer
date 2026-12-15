import {
  POPEYE_COLOURS,
  popeyeLookup
} from '@/shared/constants/popeyeLanguage';
import type { BoardCell, ChessBoard } from '@/shared/types';
import {
  fairyAttribute,
  fairyWalk,
  namedCell
} from '@/shared/utils/fairyCells';

const COLORS = { White: 'w', Black: 'b', Neutral: 'n' } as const;
const ARRAY_PIECES = 'RSBQKBSR';

export function emptyBoard(): ChessBoard {
  return Array.from({ length: 8 }, () => Array<BoardCell>(8).fill(''));
}

export function squareIndices(square: string): [number, number] {
  if (!/^[a-h][1-8]$/i.test(square))
    throw new Error(`Invalid square: ${square}.`);
  return [8 - Number(square[1]), square.toLowerCase().charCodeAt(0) - 97];
}

function put(board: ChessBoard, square: string, cell: BoardCell) {
  const [row, col] = squareIndices(square);
  if (board[row]![col])
    throw new Error(
      `More than one piece on ${square}. Underworld positions need separate diagrams.`
    );
  board[row]![col] = cell;
}

export function parsePieces(value: string, board: ChessBoard) {
  let color: 'w' | 'b' | 'n' | null = null;
  let attrs: string[] = [];
  let walk: string | null = null;
  let placed = false;
  let flagged = true;
  for (const raw of value.trim().split(/\s+/).filter(Boolean)) {
    const colour = popeyeLookup(POPEYE_COLOURS, raw);
    if (colour === 'TotalInvisible')
      throw new Error(
        'Total invisible pieces have no square, so they cannot be shown on a diagram.'
      );
    if (colour) {
      if (walk && !placed) throw new Error(`Missing squares for ${walk}.`);
      color = COLORS[colour as keyof typeof COLORS];
      attrs = [];
      walk = null;
      flagged = true;
      continue;
    }
    const attribute = flagged ? fairyAttribute(raw) : null;
    if (attribute) {
      attrs.push(attribute);
      continue;
    }
    if (!color)
      throw new Error(
        'Popeye pieces need White, Black or Neutral before the piece list.'
      );
    flagged = false;
    if (/^(?:[a-h][1-8])+$/i.test(raw) && walk) {
      for (const square of raw.match(/[a-h][1-8]/gi) ?? [])
        put(board, square, namedCell(color, walk, attrs));
      placed = true;
      continue;
    }
    if (fairyWalk(raw)) {
      if (walk && !placed) throw new Error(`Missing squares for ${walk}.`);
      placed = false;
      walk = raw.toUpperCase();
      continue;
    }
    const match = /^([a-z0-9]{1,2})((?:[a-h][1-8])+)$/i.exec(raw);
    if (!match || !fairyWalk(match[1]!))
      throw new Error(`Invalid Popeye piece: ${raw}.`);
    for (const square of match[2]!.match(/[a-h][1-8]/gi) ?? [])
      put(board, square, namedCell(color, match[1]!, attrs));
    walk = null;
  }
  if (walk && !placed) throw new Error(`Missing squares for ${walk}.`);
}

export function parseForsyth(value: string, board: ChessBoard) {
  let index = 0;
  let offset = 0;
  const text = value.replace(/\s/g, '');
  while (offset < text.length) {
    if (text[offset] === '/') {
      offset++;
      continue;
    }
    const run = /^\d+/.exec(text.slice(offset));
    if (run) {
      index += Number(run[0]);
      offset += run[0].length;
    } else {
      const match = /^([+=-])?(?:\.([a-z0-9]{2})|([a-z]))/i.exec(
        text.slice(offset)
      );
      if (!match) throw new Error('Invalid Popeye Forsyth placement.');
      const code = match[2] ?? match[3]!;
      const color =
        match[1] === '='
          ? 'n'
          : match[1] === '+'
            ? 'w'
            : match[1] === '-'
              ? 'b'
              : code[0] === code[0]!.toUpperCase()
                ? 'w'
                : 'b';
      if (index >= 64) throw new Error('This editor uses an 8 × 8 board.');
      put(
        board,
        `${String.fromCharCode(97 + (index % 8))}${8 - Math.floor(index / 8)}`,
        namedCell(color, code)
      );
      offset += match[0].length;
      index++;
    }
    if (index > 64) throw new Error('This editor uses an 8 × 8 board.');
  }
}

export function placeInitialGameArray(board: ChessBoard) {
  [...ARRAY_PIECES].forEach((walk, file) => {
    const column = String.fromCharCode(97 + file);
    put(board, `${column}1`, namedCell('w', walk));
    put(board, `${column}2`, namedCell('w', 'P'));
    put(board, `${column}7`, namedCell('b', 'P'));
    put(board, `${column}8`, namedCell('b', walk));
  });
}
