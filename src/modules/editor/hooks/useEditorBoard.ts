import {
  otherSide,
  positionContext,
  serializePosition
} from 'problemist/fairy';
import type { PopeyeMove } from 'problemist/popeye';
import { moveDestinations } from 'problemist/rules';
import { useCallback, useLayoutEffect, useMemo } from 'react';

import { cellColor } from '@/lib/chess/cellColor';
import type { Notify } from '@/lib/engines/core/types';
import { usePopeyeMoves } from '@/modules/analysis/hooks/usePopeyeMoves';
import { currentNode } from '@/modules/analysis/tree/nodes';
import { withMate } from '@/modules/analysis/tree/popeyeNotation';
import { solverPosition } from '@/modules/analysis/tree/solverPosition';
import {
  isTurnOpen,
  opposite,
  sideToMove
} from '@/modules/analysis/tree/turns';
import { usePieceImages } from '@/modules/appearance/hooks/usePieceImages';
import {
  type PositionReplacement,
  useInteractiveBoard
} from '@/modules/editor/hooks/useInteractiveBoard';

import { useDisplayedDrop } from './useDisplayedDrop';
import type { useEditorSelection } from './useEditorSelection';
import type { useMoveAnimation } from './useMoveAnimation';
import { usePromotionChoice } from './usePromotionChoice';

interface Params {
  fen: string;
  replacement: PositionReplacement | null;
  variant: 'standard' | 'fairy';
  pieceStyle: string;
  enforcing: boolean;
  onFenChange: (fen: string) => void;
  onNotify: Notify | undefined;
  select: ReturnType<typeof useEditorSelection>;
  animation: ReturnType<typeof useMoveAnimation>;
}

export function useEditorBoard({
  fen,
  replacement,
  variant,
  pieceStyle,
  enforcing,
  onFenChange,
  onNotify,
  select,
  animation
}: Params) {
  const history = useInteractiveBoard(fen, onFenChange, variant);
  const { board, tree, syncFromFen, replacePosition } = history;
  const { clearSelection, selectedSquare, selectedPalettePiece } = select;
  const { show: showAnimation, clear: clearAnimation } = animation;

  useLayoutEffect(() => {
    if (replacement?.after === fen) replacePosition(replacement);
    else syncFromFen(fen);
  }, [fen, replacement, replacePosition, syncFromFen]);

  const turnOpen = isTurnOpen(currentNode(tree));
  const hints = useMemo(() => {
    if (!enforcing || !selectedSquare) return [];
    const [row, col] = selectedSquare;
    const cell = board[row]?.[col];
    const context = positionContext(fen);
    const isOtherSide =
      variant === 'fairy' &&
      turnOpen &&
      !!cell &&
      cellColor(cell) === opposite(sideToMove(context));
    const position = isOtherSide
      ? serializePosition(board, {
          ...context,
          fenMetadata: otherSide(context.fenMetadata)
        })
      : fen;
    return moveDestinations(board, position, row, col);
  }, [enforcing, selectedSquare, board, fen, variant, turnOpen]);

  const commitPopeyeMove = useCallback(
    (checked: PopeyeMove, next: string) => {
      const move = withMate(checked, next);
      clearSelection();
      syncFromFen(next, {
        kind: 'move',
        text: move.text,
        description: `Popeye move: ${move.text}`,
        move
      });
      showAnimation(move);
    },
    [clearSelection, syncFromFen, showAnimation]
  );
  const solverFen = useMemo(() => solverPosition(tree), [tree]);
  const recordedMove = currentNode(tree).note.move;
  const popeyeMoves = usePopeyeMoves({
    previousMove:
      recordedMove && 'intent' in recordedMove
        ? (recordedMove as PopeyeMove).intent
        : undefined,
    active: variant === 'fairy',
    turnOpen,
    fen,
    solverFen,
    board,
    square: enforcing && variant === 'fairy' ? selectedSquare : null,
    onCommit: commitPopeyeMove,
    onNotify
  });

  const promotion = usePromotionChoice({
    fen,
    commitPosition: history.commitPosition,
    showAnimation
  });
  const moveChoices = {
    moves: [
      ...popeyeMoves.choices.map((move) => ({
        text: move.text,
        play: () => popeyeMoves.choose(move)
      })),
      ...promotion.choices.map((move) => ({
        text: move.note.text,
        play: () => promotion.choose(move)
      }))
    ],
    cancel: () => {
      popeyeMoves.cancel();
      promotion.cancel();
    }
  };

  const { drop, remove } = useDisplayedDrop({
    fen,
    board,
    variant,
    enforcing,
    turnOpen,
    askPromotion: promotion.ask,
    handlePieceDrop: history.handlePieceDrop,
    handlePieceRemove: history.handlePieceRemove,
    commitPosition: history.commitPosition,
    movePopeyePiece: popeyeMoves.move,
    showAnimation,
    clearAnimation,
    onNotify
  });

  const animatedBefore = animation.animated?.move.animation?.before;
  const { pieceImages, error: pieceError } = usePieceImages(pieceStyle, {
    board: animatedBefore ? [...board, ...animatedBefore] : board,
    selectedPiece: selectedPalettePiece
  });

  return {
    history,
    board,
    tree,
    enforcing,
    hints: popeyeMoves.destinations ?? hints,
    popeyeMoves,
    solverFen,
    moveChoices,
    drop,
    remove,
    pieceImages,
    pieceError
  };
}
