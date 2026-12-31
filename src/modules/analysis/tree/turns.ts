import { indicesToSquare } from 'problemist';
import {
  type PositionContext,
  positionContext,
  serializePosition
} from 'problemist/fairy';
import type { PopeyeMove } from 'problemist/popeye';
import { mustAnswerCheck } from 'problemist/rules';

import { cellColor } from '@/lib/chess/cellColor';
import type { PreviewMove } from '@/lib/engines/core/types';
import type { ChessBoard } from '@/lib/types';

import type { AnalysisNode, BoardSnapshot } from './model';

export type Side = 'w' | 'b';

const SERIES = /^(?:exact-)?p?ser-/i;
const BLACK_LEADS = /^(?:exact-)?(?:p?ser-)?h(?![rs])/i;
const COLOURS_SWAPPED = /\b(?:HalfDuplex|WhiteToPlay)\b/i;

export const commandText = ({ commands = [] }: PositionContext, name: string) =>
  commands
    .filter(({ keyword }) => keyword === name)
    .map(({ value }) => value)
    .join(' ');

export const opposite = (side: Side): Side => (side === 'w' ? 'b' : 'w');

export const sideToMove = ({ fenMetadata }: PositionContext): Side =>
  fenMetadata.startsWith('b') ? 'b' : 'w';

export const isColourSwapped = (metadata: PositionContext): boolean =>
  COLOURS_SWAPPED.test(commandText(metadata, 'option'));

export const leadingSide = (metadata: PositionContext): Side =>
  BLACK_LEADS.test(commandText(metadata, 'stipulation')) !==
  isColourSwapped(metadata)
    ? 'b'
    : 'w';

export const sidesAllowed = (
  color: Side | 'n',
  metadata: PositionContext,
  turnOpen: boolean
): Side[] =>
  (['w', 'b'] as const).filter(
    (side) =>
      (color === 'n' || color === side) &&
      (turnOpen || side === sideToMove(metadata))
  );

export const isTurnOpen = ({
  note,
  position
}: Pick<AnalysisNode, 'note' | 'position'>): boolean =>
  note.kind !== 'move' ||
  SERIES.test(commandText(position.metadata, 'stipulation'));

export function awaitsReply({
  note,
  position: { board, metadata }
}: Pick<AnalysisNode, 'note' | 'position'>): boolean {
  return (
    note.kind === 'move' &&
    sideToMove(metadata) !== leadingSide(metadata) &&
    !commandText(metadata, 'condition') &&
    mustAnswerCheck(serializePosition(board, metadata))
  );
}

export function moverOf(
  before: ChessBoard,
  move: PreviewMove | PopeyeMove | undefined
): Side | undefined {
  if (move?.fen) return opposite(sideToMove(positionContext(move.fen)));
  if (!move || !('intent' in move)) return undefined;
  const { from } = move.intent;
  const cell = before[Math.floor(from / 8)]?.[from % 8];
  const color = cell ? cellColor(cell) : 'n';
  return color === 'n' ? undefined : color;
}

const HOME_SQUARES: Record<string, readonly [number, number]> = {
  K: [7, 7],
  Q: [7, 0],
  k: [0, 7],
  q: [0, 0]
};

const canStillCastle = (board: ChessBoard, right: string) => {
  const home = HOME_SQUARES[right];
  if (!home) return false;
  const [row, col] = home;
  const [king, rook] = row === 7 ? ['K', 'R'] : ['k', 'r'];
  return board[row]?.[4] === king && board[row]?.[col] === rook;
};

function pawnStep(before: ChessBoard, move: PreviewMove | PopeyeMove) {
  if (!('intent' in move)) return { resets: false, passed: '-' };
  const { from, to, capture } = move.intent;
  const isPawn = /^p$/i.test(before[Math.floor(from / 8)]?.[from % 8] ?? '');
  const isDouble =
    isPawn && Math.abs(to - from) === 16 && [1, 6].includes(from >> 3);
  return {
    resets: isPawn || capture >= 0,
    passed: isDouble ? indicesToSquare((from + to) >> 4, from % 8) : '-'
  };
}

export function passTurn(
  { board, metadata }: BoardSnapshot,
  move: PreviewMove | PopeyeMove
): PositionContext {
  const mover = moverOf(board, move) ?? sideToMove(metadata);
  const [, castling = '-', , halfmove = '0', fullmove = '1'] =
    metadata.fenMetadata.split(' ');
  const rights = [...castling]
    .filter((right) => canStillCastle(move.board, right))
    .join('');
  const { resets, passed } = pawnStep(board, move);
  const quiet = resets ? 0 : Number(halfmove) + 1;
  const number = Number(fullmove) + (mover === 'b' ? 1 : 0);
  return {
    ...metadata,
    fenMetadata: `${opposite(mover)} ${rights || '-'} ${passed} ${quiet} ${number}`
  };
}
