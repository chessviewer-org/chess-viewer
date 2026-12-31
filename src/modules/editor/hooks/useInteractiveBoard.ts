import { createEmptyBoard } from 'problemist';
import { serializePosition } from 'problemist/fairy';
import { useCallback, useMemo } from 'react';

import type { PreviewMove } from '@/lib/engines/core/types';
import { useLocalStorage } from '@/lib/hooks/useLocalStorage';
import type { BoardCell, ChessBoard } from '@/lib/types';
import { useTreeNavigation } from '@/modules/analysis/hooks/useTreeNavigation';
import type { AnalysisTree, MoveNote } from '@/modules/analysis/tree/model';
import { currentNode } from '@/modules/analysis/tree/nodes';
import {
  analysisNodeFen,
  appendAnalysisPosition,
  createAnalysisTree,
  syncAnalysisPosition
} from '@/modules/analysis/tree/operations';
import { inPopeyeNotation } from '@/modules/analysis/tree/popeyeNotation';
import { restoreAnalysisTree } from '@/modules/analysis/tree/storage';
import { type HistoryAction } from '@/modules/analysis/tree/treeEdits';
import { isTurnOpen } from '@/modules/analysis/tree/turns';
import {
  EMPTY_METADATA,
  positionOf,
  removeAt,
  resolveDrop
} from '@/modules/editor/interactiveBoardModel';

export interface PositionReplacement {
  before: string;
  after: string;
}

interface UseInteractiveBoardResult {
  board: ChessBoard;
  handlePieceDrop: (
    piece: BoardCell,
    fromRow: number | undefined,
    fromCol: number | undefined,
    toRow: number,
    toCol: number,
    isFromPalette: boolean
  ) => PreviewMove | undefined;
  handlePieceRemove: (row: number, col: number) => void;
  commitPosition: (
    board: ChessBoard,
    fenMetadata: string,
    note?: MoveNote
  ) => void;
  syncFromFen: (fen: string, note?: MoveNote) => void;
  replacePosition: (replacement: PositionReplacement) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  tree: AnalysisTree;
  jumpTo: (id: number) => void;
  playLine: (moves: readonly PreviewMove[], selectedIndex: number) => void;
  editHistory: (action: HistoryAction) => void;
  restoreHistoryEdit: () => void;
  canRestoreHistoryEdit: boolean;
}

export function useInteractiveBoard(
  initialFen: string,
  onFenChange: ((fen: string) => void) | undefined,
  variant: 'standard' | 'fairy'
): UseInteractiveBoardResult {
  const [storedTree, setTree] = useLocalStorage<unknown>(
    `analysis-tree-${variant}`,
    null
  );
  const tree = useMemo(
    () =>
      restoreAnalysisTree(storedTree) ??
      createAnalysisTree(
        positionOf(initialFen) ?? {
          board: createEmptyBoard(),
          metadata: EMPTY_METADATA
        }
      ),
    [storedTree, initialFen]
  );
  const { board, metadata } = currentNode(tree).position;
  const [storedBackup, setHistoryBackup] = useLocalStorage<unknown>(
    `analysis-backup-${variant}`,
    null
  );
  const historyBackup = useMemo(
    () => restoreAnalysisTree(storedBackup),
    [storedBackup]
  );
  const currentFen = useMemo(
    () => serializePosition(board, metadata),
    [board, metadata]
  );

  const applyTree = useCallback(
    (next: AnalysisTree) => {
      if (next === tree) return;
      setTree(next);
      onFenChange?.(analysisNodeFen(currentNode(next)));
    },
    [tree, onFenChange, setTree]
  );

  const commitMove = useCallback(
    (newBoard: ChessBoard, newMeta = metadata, note?: MoveNote) => {
      setHistoryBackup(null);
      applyTree(
        appendAnalysisPosition(
          tree,
          { board: newBoard, metadata: newMeta },
          note
        )
      );
    },
    [tree, metadata, applyTree, setHistoryBackup]
  );

  const handlePieceDrop = useCallback(
    (
      piece: BoardCell,
      fromRow: number | undefined,
      fromCol: number | undefined,
      toRow: number,
      toCol: number,
      isFromPalette: boolean
    ) => {
      const dropped = resolveDrop(
        { board, metadata },
        piece,
        [fromRow, fromCol],
        [toRow, toCol],
        isFromPalette,
        isTurnOpen(currentNode(tree))
      );
      if (!dropped) return undefined;
      const outcome =
        variant === 'fairy' &&
        dropped.preview &&
        fromRow !== undefined &&
        fromCol !== undefined
          ? inPopeyeNotation(board, dropped, [fromRow, fromCol], [toRow, toCol])
          : dropped;
      commitMove(
        outcome.position.board,
        outcome.position.metadata,
        outcome.note
      );
      return outcome.preview;
    },
    [board, metadata, tree, variant, commitMove]
  );

  const handlePieceRemove = useCallback(
    (row: number, col: number) => {
      const outcome = removeAt({ board, metadata }, row, col);
      if (outcome)
        commitMove(
          outcome.position.board,
          outcome.position.metadata,
          outcome.note
        );
    },
    [board, metadata, commitMove]
  );

  const commitPosition = useCallback(
    (nextBoard: ChessBoard, fenMetadata: string, note?: MoveNote) =>
      commitMove(nextBoard, { ...metadata, fenMetadata }, note),
    [commitMove, metadata]
  );

  const syncFromFen = useCallback(
    (fen: string, note?: MoveNote) => {
      if (fen === currentFen) return;
      const next = positionOf(fen);
      if (next) {
        setHistoryBackup(null);
        applyTree(syncAnalysisPosition(tree, next, note));
      }
    },
    [currentFen, applyTree, tree, setHistoryBackup]
  );

  const replacePosition = useCallback(
    ({ before, after }: PositionReplacement) => {
      const next = positionOf(after);
      if (!next) return;
      const previous = tree.nextId === 1 ? positionOf(before) : null;
      const base = previous ? createAnalysisTree(previous) : tree;
      const replaced = appendAnalysisPosition(base, next);
      if (replaced === base) return;
      setHistoryBackup(null);
      applyTree(replaced);
    },
    [applyTree, tree, setHistoryBackup]
  );

  const navigation = useTreeNavigation({
    tree,
    applyTree,
    historyBackup,
    setHistoryBackup
  });

  return {
    board,
    handlePieceDrop,
    handlePieceRemove,
    commitPosition,
    syncFromFen,
    replacePosition,
    tree,
    ...navigation
  };
}
