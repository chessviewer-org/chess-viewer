import type { PopeyeMove } from 'problemist/popeye';
import { moveDestinations } from 'problemist/rules';
import { useCallback, useLayoutEffect, useMemo } from 'react';

import type { Notify } from '@/lib/engines/core/types';
import { usePopeyeMoves } from '@/modules/analysis/hooks/usePopeyeMoves';
import { currentNode } from '@/modules/analysis/tree/nodes';
import { usePieceImages } from '@/modules/appearance/hooks/usePieceImages';
import {
  type PositionReplacement,
  useInteractiveBoard
} from '@/modules/editor/hooks/useInteractiveBoard';

import { useDisplayedDrop } from './useDisplayedDrop';
import type { useEditorSelection } from './useEditorSelection';
import type { useMoveAnimation } from './useMoveAnimation';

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

  const hints = useMemo(
    () =>
      enforcing && selectedSquare
        ? moveDestinations(board, fen, selectedSquare[0], selectedSquare[1])
        : [],
    [enforcing, selectedSquare, board, fen]
  );

  const commitPopeyeMove = useCallback(
    (move: PopeyeMove, next: string) => {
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
  const recordedMove = currentNode(tree).note.move;
  const popeyeMoves = usePopeyeMoves({
    previousMove:
      recordedMove && 'intent' in recordedMove
        ? (recordedMove as PopeyeMove).intent
        : undefined,
    active: enforcing && variant === 'fairy',
    fen,
    board,
    onCommit: commitPopeyeMove,
    onNotify
  });

  const { drop, remove } = useDisplayedDrop({
    fen,
    board,
    variant,
    enforcing,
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
    hints,
    popeyeMoves,
    drop,
    remove,
    pieceImages,
    pieceError
  };
}
