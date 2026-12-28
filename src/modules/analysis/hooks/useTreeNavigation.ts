import { useCallback } from 'react';

import type { PreviewMove } from '@/lib/engines/core/types';
import type { AnalysisTree } from '@/modules/analysis/tree/model';
import { currentNode } from '@/modules/analysis/tree/nodes';
import {
  nextAnalysisNode,
  playAnalysisLine,
  selectAnalysisNode
} from '@/modules/analysis/tree/operations';
import {
  editAnalysisTree,
  type HistoryAction
} from '@/modules/analysis/tree/treeEdits';

interface Params {
  tree: AnalysisTree;
  applyTree: (tree: AnalysisTree) => void;
  historyBackup: AnalysisTree | null;
  setHistoryBackup: (value: AnalysisTree | null) => void;
}

export function useTreeNavigation({
  tree,
  applyTree,
  historyBackup,
  setHistoryBackup
}: Params) {
  const jumpTo = useCallback(
    (id: number) => applyTree(selectAnalysisNode(tree, id)),
    [tree, applyTree]
  );
  const parent = currentNode(tree).parent;
  const next = nextAnalysisNode(tree);
  const undo = useCallback(() => {
    if (parent !== null) jumpTo(parent);
  }, [parent, jumpTo]);
  const redo = useCallback(() => {
    if (next !== undefined) jumpTo(next);
  }, [next, jumpTo]);
  const playLine = useCallback(
    (moves: readonly PreviewMove[], selectedIndex: number) => {
      setHistoryBackup(null);
      applyTree(playAnalysisLine(tree, moves, selectedIndex));
    },
    [tree, applyTree, setHistoryBackup]
  );
  const editHistory = useCallback(
    (action: HistoryAction) => {
      const edited = editAnalysisTree(tree, action);
      if (edited === tree) return;
      setHistoryBackup(tree);
      applyTree(edited);
    },
    [tree, applyTree, setHistoryBackup]
  );
  const restoreHistoryEdit = useCallback(() => {
    if (!historyBackup) return;
    applyTree(historyBackup);
    setHistoryBackup(null);
  }, [applyTree, historyBackup, setHistoryBackup]);

  return {
    undo,
    redo,
    canUndo: parent !== null,
    canRedo: next !== undefined,
    jumpTo,
    playLine,
    editHistory,
    restoreHistoryEdit,
    canRestoreHistoryEdit: historyBackup !== null
  };
}
