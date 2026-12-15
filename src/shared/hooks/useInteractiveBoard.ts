import { createEmptyBoard } from '@chessviewer-org/chess-viewer';
import { useCallback, useMemo } from 'react';

import type {
  AnalysisTree,
  MoveNote
} from '@/components/interactions/Analysis/tree/model';
import {
  analysisNodeFen,
  appendAnalysisPosition,
  createAnalysisTree,
  type HistoryAction,
  syncAnalysisPosition
} from '@/components/interactions/Analysis/tree/operations';
import { restoreAnalysisTree } from '@/components/interactions/Analysis/tree/storage';
import type { PreviewMove } from '@/engines/core/types';
import type { BoardCell, ChessBoard } from '@/shared/types';
import { serializePosition } from '@/shared/utils/fenParser';
import {
  EMPTY_METADATA,
  positionOf,
  removeAt,
  resolveDrop
} from '@/shared/utils/interactiveBoardModel';

import { useLocalStorage } from './useLocalStorage';
import { useTreeNavigation } from './useTreeNavigation';

export interface UseInteractiveBoardResult {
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
  const { board, metadata } = tree.nodes[tree.current]!.position;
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
      onFenChange?.(analysisNodeFen(next.nodes[next.current]!));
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
      const outcome = resolveDrop(
        { board, metadata },
        piece,
        [fromRow, fromCol],
        [toRow, toCol],
        isFromPalette
      );
      if (!outcome) return undefined;
      commitMove(
        outcome.position.board,
        outcome.position.metadata,
        outcome.note
      );
      return outcome.preview;
    },
    [board, metadata, commitMove]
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
    tree,
    ...navigation
  };
}
