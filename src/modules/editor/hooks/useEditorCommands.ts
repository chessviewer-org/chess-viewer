import { useCallback, useMemo } from 'react';

import { boardsEqual } from '@/lib/chess/boardUpdates';
import { cellAt } from '@/lib/chess/boardUpdates';
import { cellColor } from '@/lib/chess/cellColor';
import type { PreviewMove } from '@/lib/engines/core/types';
import { useEditorKeyboard } from '@/lib/hooks/useKeyboard';
import type { ChessBoard } from '@/lib/types';
import {
  type HistoryStep,
  historyTargets
} from '@/modules/analysis/tree/navigation';
import { playedGame } from '@/modules/analysis/tree/nodes';
import { resolveBoardClick } from '@/modules/board/clickSelection';

import type { useAnalysisPanel } from './useAnalysisPanel';
import type { useEditorBoard } from './useEditorBoard';
import type { useEditorSelection } from './useEditorSelection';
import type { useMoveAnimation } from './useMoveAnimation';

const isSameSide = (
  board: ChessBoard,
  a: readonly [number, number],
  b: readonly [number, number]
) => {
  const [first, second] = [cellAt(board, ...a), cellAt(board, ...b)];
  return !!first && !!second && cellColor(first) === cellColor(second);
};

interface Params {
  editor: ReturnType<typeof useEditorBoard>;
  select: ReturnType<typeof useEditorSelection>;
  animation: ReturnType<typeof useMoveAnimation>;
  analysis: ReturnType<typeof useAnalysisPanel>;
  onFlip: () => void;
}

export function useEditorCommands({
  editor,
  select,
  animation,
  analysis,
  onFlip
}: Params) {
  const { history, tree, board, enforcing, hints, drop, remove } = editor;
  const {
    selection,
    setSelection,
    selectedSquare,
    clearSelection,
    clearHeld,
    clearTool
  } = select;
  const { show: showAnimation, clear: clearAnimation } = animation;
  const { undo: undoBoard, redo: redoBoard, jumpTo, playLine } = history;

  const resetView = useCallback(() => {
    clearSelection();
    clearAnimation();
  }, [clearSelection, clearAnimation]);

  const undo = useCallback(() => {
    resetView();
    undoBoard();
  }, [resetView, undoBoard]);

  const redo = useCallback(() => {
    resetView();
    redoBoard();
  }, [resetView, redoBoard]);

  const jumpToNode = useCallback(
    (id: number) => {
      resetView();
      jumpTo(id);
    },
    [resetView, jumpTo]
  );

  const playEngineLine = useCallback(
    (moves: readonly PreviewMove[], selectedIndex: number) => {
      const move = moves[selectedIndex];
      if (!move) return;
      clearSelection();
      playLine(moves, selectedIndex);
      showAnimation(
        move.animation && boardsEqual(board, move.animation.before)
          ? move
          : null
      );
    },
    [board, clearSelection, playLine, showAnimation]
  );

  const deleteSelected = useCallback(() => {
    if (!selectedSquare) return;
    remove(selectedSquare[0], selectedSquare[1]);
    setSelection(null);
  }, [selectedSquare, remove, setSelection]);

  const selectSquare = useCallback(
    (row: number, col: number) => {
      clearHeld();
      const result = resolveBoardClick(board, selection, row, col);
      const from = result.drop?.from;
      if (
        enforcing &&
        from &&
        isSameSide(board, from, [row, col]) &&
        !hints.some(({ to }) => to[0] === row && to[1] === col)
      ) {
        setSelection({ source: 'board', square: [row, col] });
        return;
      }
      setSelection(result.selection);
      if (!result.drop) return;
      const played = drop(
        result.drop.piece,
        result.drop.from?.[0],
        result.drop.from?.[1],
        row,
        col,
        result.drop.from === null
      );
      if (played?.animation) showAnimation(played);
    },
    [
      board,
      enforcing,
      hints,
      selection,
      drop,
      clearHeld,
      setSelection,
      showAnimation
    ]
  );

  const escape = useCallback(() => {
    clearSelection();
    clearTool();
  }, [clearSelection, clearTool]);

  const historyActions = useMemo(() => {
    if (!analysis.open) return {};
    const go = (step: HistoryStep) => () => {
      const target = historyTargets(tree, playedGame(tree))[step];
      if (target !== undefined) jumpToNode(target);
    };
    return {
      onStart: go('start'),
      onPrevious: go('previous'),
      onNext: go('next'),
      onEnd: go('end')
    };
  }, [analysis.open, tree, jumpToNode]);

  const keyboardActions = useMemo(
    () => ({
      ...historyActions,
      onFlip,
      onUndo: undo,
      onRedo: redo,
      onDelete: deleteSelected,
      onEscape: analysis.open ? analysis.close : escape
    }),
    [
      historyActions,
      onFlip,
      undo,
      redo,
      deleteSelected,
      escape,
      analysis.open,
      analysis.close
    ]
  );
  useEditorKeyboard(keyboardActions);

  return {
    resetView,
    undo,
    redo,
    jumpToNode,
    playEngineLine,
    deleteSelected,
    selectSquare
  };
}
