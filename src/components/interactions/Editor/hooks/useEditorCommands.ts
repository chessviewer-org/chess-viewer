import { useCallback, useMemo } from 'react';

import { boardsEqual } from '@/components/interactions/Board/boardUpdates';
import { resolveBoardClick } from '@/components/interactions/Board/clickSelection';
import type { PreviewMove } from '@/engines/core/types';
import { useEditorKeyboard } from '@/shared/hooks/useKeyboard';

import type { useAnalysisPanel } from './useAnalysisPanel';
import type { useEditorBoard } from './useEditorBoard';
import type { useEditorSelection } from './useEditorSelection';
import type { useMoveAnimation } from './useMoveAnimation';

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
  const { history, board, drop, remove } = editor;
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
    [board, selection, drop, clearHeld, setSelection, showAnimation]
  );

  const escape = useCallback(() => {
    clearSelection();
    clearTool();
  }, [clearSelection, clearTool]);

  const keyboardActions = useMemo(
    () => ({
      onFlip,
      onUndo: undo,
      onRedo: redo,
      onDelete: deleteSelected,
      onEscape: analysis.open ? analysis.close : escape
    }),
    [onFlip, undo, redo, deleteSelected, escape, analysis.open, analysis.close]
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
