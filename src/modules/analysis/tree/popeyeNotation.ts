import { indicesToSquare } from 'problemist';
import { parseNamedCell, positionContext } from 'problemist/fairy';
import type { PopeyeMove } from 'problemist/popeye';
import { isOrthodoxBoard, legalMoves, readPosition } from 'problemist/rules';

import type { ChessBoard } from '@/lib/types';

import type { BoardMoveOutcome } from './editorMoves';
import { commandText } from './turns';

const POPEYE_LETTERS: Record<string, string> = { P: '', N: 'S' };

const popeyeLetter = (cell: string) => {
  const letter = parseNamedCell(cell)?.walk ?? cell.toUpperCase();
  return POPEYE_LETTERS[letter] ?? letter;
};

export function withMate(move: PopeyeMove, next: string): PopeyeMove {
  if (
    !move.text.endsWith(' +') ||
    !isOrthodoxBoard(move.board) ||
    commandText(positionContext(next), 'condition') ||
    legalMoves(readPosition(next)).length > 0
  )
    return move;
  return { ...move, text: move.text.replace(/\+$/, '#') };
}

export function inPopeyeNotation(
  board: ChessBoard,
  outcome: BoardMoveOutcome,
  from: [number, number],
  to: [number, number]
): BoardMoveOutcome {
  const { note, preview, position } = outcome;
  if (note.kind !== 'move') return outcome;
  const isCapture = note.text.includes('x');
  const isPassing = isCapture && !board[to[0]]?.[to[1]];
  const [, promoted] = /=([QRBN])/.exec(note.text) ?? [];
  const [mark] = /[+#]$/.exec(note.text) ?? [];
  const castling = /^O-O(?:-O)?/.exec(note.text)?.[0].replaceAll('O', '0');
  const text = [
    castling ??
      [
        popeyeLetter(board[from[0]]?.[from[1]] ?? ''),
        indicesToSquare(...from),
        isCapture ? '*' : '-',
        indicesToSquare(...to),
        promoted ? `=${popeyeLetter(promoted)}` : ''
      ].join(''),
    isPassing ? 'ep.' : '',
    mark ?? ''
  ]
    .filter(Boolean)
    .join(' ');
  const move: PopeyeMove = {
    text,
    board: position.board,
    ...(preview.animation ? { animation: preview.animation } : {}),
    intent: {
      from: from[0] * 8 + from[1],
      to: to[0] * 8 + to[1],
      capture: isCapture ? (isPassing ? from[0] : to[0]) * 8 + to[1] : -1,
      via: -1,
      exchange: false
    }
  };
  return {
    position,
    note: { kind: 'move', text, description: `Played ${text}`, move },
    preview: move
  };
}
