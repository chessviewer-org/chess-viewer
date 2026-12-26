import { positionContext, serializePosition } from 'problemist/fairy';
import { boardMove } from 'problemist/rules';
import { useCallback } from 'react';

import type { Notify, PreviewMove } from '@/lib/engines/core/types';
import { t } from '@/lib/language/translate';
import type { ChessBoard } from '@/lib/types';
import type { useInteractiveBoard } from '@/modules/editor/hooks/useInteractiveBoard';

type InteractiveBoard = ReturnType<typeof useInteractiveBoard>;

const RULES_BLOCK_ADD =
  'Turn off "Enforce chess rules" to add pieces from the palette.';
const RULES_BLOCK_REMOVE = 'Turn off "Enforce chess rules" to remove pieces.';

interface Params {
  fen: string;
  board: ChessBoard;
  variant: 'standard' | 'fairy';
  enforcing: boolean;
  handlePieceDrop: InteractiveBoard['handlePieceDrop'];
  handlePieceRemove: InteractiveBoard['handlePieceRemove'];
  commitPosition: InteractiveBoard['commitPosition'];
  movePopeyePiece: (
    fromRow: number,
    fromCol: number,
    toRow: number,
    toCol: number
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
      if (!enforcing)
        return handlePieceDrop(
          piece,
          fromRow,
          fromCol,
          toRow,
          toCol,
          fromPalette
        );

      if (fromPalette) {
        onNotify?.(t(RULES_BLOCK_ADD), 'info');
        return undefined;
      }

      const isMove =
        fromRow !== undefined &&
        fromCol !== undefined &&
        (fromRow !== toRow || fromCol !== toCol);
      if (!isMove) return undefined;

      if (variant === 'fairy') {
        void movePopeyePiece(fromRow, fromCol, toRow, toCol);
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
