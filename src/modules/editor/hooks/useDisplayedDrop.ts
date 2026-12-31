import { positionContext, serializePosition } from 'problemist/fairy';
import { boardMove } from 'problemist/rules';
import { useCallback } from 'react';

import type { Notify, PreviewMove } from '@/lib/engines/core/types';
import { t } from '@/lib/language/translate';
import type { ChessBoard } from '@/lib/types';
import {
  type BoardMoveOutcome,
  promotionMoves
} from '@/modules/analysis/tree/editorMoves';
import { inPopeyeNotation } from '@/modules/analysis/tree/popeyeNotation';
import type { useInteractiveBoard } from '@/modules/editor/hooks/useInteractiveBoard';

type InteractiveBoard = ReturnType<typeof useInteractiveBoard>;

const RULES_BLOCK_ADD =
  'Turn off "Enforce chess rules" to add pieces from the palette.';
const RULES_BLOCK_REMOVE = 'Turn off "Enforce chess rules" to remove pieces.';

const needsSolver = (fen: string, board: ChessBoard) =>
  board.some((rank, row) =>
    rank.some(
      (cell, col) =>
        cell && boardMove(fen, board, [row, col], [row, col]) === 'free'
    )
  );

const triesCastling = (
  fen: string,
  board: ChessBoard,
  from: [number, number],
  to: [number, number]
) =>
  /^k$/i.test(board[from[0]]?.[from[1]] ?? '') &&
  from[0] === to[0] &&
  Math.abs(from[1] - to[1]) === 2 &&
  !boardMove(fen, board, from, to);

interface Params {
  fen: string;
  board: ChessBoard;
  variant: 'standard' | 'fairy';
  enforcing: boolean;
  turnOpen: boolean;
  askPromotion: (options: readonly BoardMoveOutcome[]) => void;
  handlePieceDrop: InteractiveBoard['handlePieceDrop'];
  handlePieceRemove: InteractiveBoard['handlePieceRemove'];
  commitPosition: InteractiveBoard['commitPosition'];
  movePopeyePiece: (
    fromRow: number,
    fromCol: number,
    toRow: number,
    toCol: number,
    onIllegal?: () => void
  ) => unknown;
  showAnimation: (move: PreviewMove) => void;
  clearAnimation: () => void;
  onNotify?: Notify | undefined;
}

export function useDisplayedDrop({
  fen,
  board,
  variant,
  enforcing,
  turnOpen,
  askPromotion,
  handlePieceDrop,
  handlePieceRemove,
  commitPosition,
  movePopeyePiece,
  showAnimation,
  clearAnimation,
  onNotify
}: Params) {
  const drop = useCallback<InteractiveBoard['handlePieceDrop']>(
    (piece, fromRow, fromCol, toRow, toCol, fromPalette) => {
      clearAnimation();
      const current = { board, metadata: positionContext(fen) };
      const isMove =
        !fromPalette &&
        fromRow !== undefined &&
        fromCol !== undefined &&
        (fromRow !== toRow || fromCol !== toCol);
      if (!enforcing) {
        const place = () =>
          handlePieceDrop(piece, fromRow, fromCol, toRow, toCol, fromPalette);
        if (!isMove) return place();
        const from: [number, number] = [fromRow, fromCol];
        const to: [number, number] = [toRow, toCol];
        if (
          variant === 'standard' ||
          !(needsSolver(fen, board) || triesCastling(fen, board, from, to))
        ) {
          const options = promotionMoves(current, from, to, turnOpen);
          if (options.length === 0) return place();
          askPromotion(
            variant === 'fairy'
              ? options.map((option) =>
                  inPopeyeNotation(board, option, from, to)
                )
              : options
          );
          return undefined;
        }
        void movePopeyePiece(fromRow, fromCol, toRow, toCol, () => {
          const placed = place();
          if (placed) showAnimation(placed);
        });
        return undefined;
      }

      if (fromPalette) {
        onNotify?.(t(RULES_BLOCK_ADD), 'info');
        return undefined;
      }

      if (!isMove) return undefined;

      if (variant === 'fairy') {
        void movePopeyePiece(fromRow, fromCol, toRow, toCol);
        return undefined;
      }

      const options = promotionMoves(
        current,
        [fromRow, fromCol],
        [toRow, toCol]
      );
      if (options.length > 0) {
        askPromotion(options);
        return undefined;
      }

      const result = boardMove(fen, board, [fromRow, fromCol], [toRow, toCol]);
      if (result === 'free') {
        handlePieceDrop(piece, fromRow, fromCol, toRow, toCol, false);
      } else if (result) {
        commitPosition(result.board, result.fenMetadata, {
          kind: 'move',
          text: result.text,
          description: `Played ${result.text}`,
          move: {
            text: result.text,
            board: result.board,
            fen: serializePosition(result.board, {
              ...positionContext(fen),
              fenMetadata: result.fenMetadata
            }),
            animation: result.animation
          }
        });
        showAnimation({
          text: '',
          board: result.board,
          animation: result.animation
        });
      }
      return undefined;
    },
    [
      enforcing,
      turnOpen,
      askPromotion,
      variant,
      movePopeyePiece,
      fen,
      board,
      handlePieceDrop,
      commitPosition,
      showAnimation,
      clearAnimation,
      onNotify
    ]
  );

  const remove = useCallback(
    (row: number, col: number) => {
      if (enforcing) onNotify?.(t(RULES_BLOCK_REMOVE), 'info');
      else handlePieceRemove(row, col);
    },
    [enforcing, handlePieceRemove, onNotify]
  );

  return { drop, remove };
}
