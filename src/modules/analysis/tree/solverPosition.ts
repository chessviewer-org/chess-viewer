import { type PositionContext, serializePosition } from 'problemist/fairy';
import {
  isPopeye,
  keywordSegments,
  OPTION_GRAMMAR,
  popeyeFenOptions,
  type PopeyeMove
} from 'problemist/popeye';

import type { AnalysisNode, AnalysisTree } from './model';
import { currentNode, movesPlayed } from './nodes';
import { analysisNodeFen } from './operations';

const HOMES = [
  ['a1', 56, 'R'],
  ['e1', 60, 'K'],
  ['h1', 63, 'R'],
  ['a8', 0, 'r'],
  ['e8', 4, 'k'],
  ['h8', 7, 'r']
] as const;

const REPLACED_OPTIONS = new Set([
  'NoCastling',
  'EnPassant',
  'SetPlay',
  'Try',
  'Duplex',
  'StartMoveNumber'
]);
const REPLACED_COMMANDS = new Set(['option', 'twin', 'zeroposition']);

const pieceAt = ({ position }: AnalysisNode, index: number) =>
  position.board[Math.floor(index / 8)]?.[index % 8];

function withoutCastling(
  moves: ReadonlyArray<[AnalysisNode, AnalysisNode]>,
  initial: readonly string[]
): Set<string> {
  const lost = new Set(initial);
  for (const [before, after] of moves) {
    const { move } = after.note;
    const target =
      move && 'intent' in move ? (move as PopeyeMove).intent.to : undefined;
    for (const [square, index, piece] of HOMES) {
      const stood = pieceAt(before, index) === piece;
      const stands = pieceAt(after, index) === piece;
      if (stood && !stands) lost.add(square);
      if (!stood && stands && target !== undefined && target !== index)
        lost.delete(square);
    }
  }
  return lost;
}

function solverOptions(
  { commands = [], fenMetadata }: PositionContext,
  moves: ReadonlyArray<[AnalysisNode, AnalysisNode]>
) {
  const segments = commands
    .filter(({ keyword }) => keyword === 'option')
    .flatMap(({ value }) => keywordSegments(value, OPTION_GRAMMAR));
  const barred = segments
    .filter(({ keyword }) => keyword === 'NoCastling')
    .flatMap(
      ({ tokens }) =>
        tokens
          .slice(1)
          .join('')
          .match(/[a-h][1-8]/g) ?? []
    );
  const castling = [...withoutCastling(moves, barred)].join('');
  const enPassant = popeyeFenOptions(`8/8/8/8/8/8/8/8 ${fenMetadata}`)
    .map(({ value }) => value)
    .filter((value) => value.startsWith('EnPassant'));
  return [
    ...segments
      .filter(({ keyword }) => !keyword || !REPLACED_OPTIONS.has(keyword))
      .map(({ tokens }) => tokens.join(' ')),
    ...(castling ? [`NoCastling ${castling}`] : []),
    ...enPassant
  ];
}

export function solverPosition(tree: AnalysisTree): string {
  const node = currentNode(tree);
  const fen = analysisNodeFen(node);
  const moves = movesPlayed(tree);
  if (moves.length === 0 || !isPopeye(fen)) return fen;
  const { board, metadata } = node.position;
  return serializePosition(board, {
    ...metadata,
    commands: [
      ...(metadata.commands ?? []).filter(
        ({ keyword }) => !REPLACED_COMMANDS.has(keyword)
      ),
      ...solverOptions(metadata, moves).map((value) => ({
        keyword: 'option',
        value
      }))
    ]
  });
}
