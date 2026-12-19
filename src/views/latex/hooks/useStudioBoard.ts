import { useCallback, useMemo } from 'react';

import { serializePosition } from '@/lib/chess/fenParser';
import type { BoardCell } from '@/lib/types';
import { resolveBoardClick } from '@/modules/board/clickSelection';
import {
  positionOf,
  removeAt,
  resolveDrop
} from '@/modules/board/interactiveBoardModel';
import { useEditorSelection } from '@/modules/editor/hooks/useEditorSelection';

export function useStudioBoard(fen: string, onChange: (fen: string) => void) {
  const snapshot = useMemo(() => positionOf(fen), [fen]);
  const selection = useEditorSelection(fen);
  const drop = useCallback(
    (
      piece: BoardCell,
      fromRow: number | undefined,
      fromCol: number | undefined,
      toRow: number,
      toCol: number,
      palette: boolean
    ) => {
      if (!snapshot) return;
      const outcome = resolveDrop(
        snapshot,
        piece,
        [fromRow, fromCol],
        [toRow, toCol],
        palette
      );
      if (outcome)
        onChange(
          serializePosition(outcome.position.board, outcome.position.metadata)
        );
    },
    [snapshot, onChange]
  );
  const remove = useCallback(
    (row: number, col: number) => {
      if (!snapshot) return;
      const outcome = removeAt(snapshot, row, col);
      if (outcome)
        onChange(
          serializePosition(outcome.position.board, outcome.position.metadata)
        );
    },
    [snapshot, onChange]
  );
  const selectSquare = useCallback(
    (row: number, col: number) => {
      if (!snapshot) return;
      selection.clearHeld();
      const result = resolveBoardClick(
        snapshot.board,
        selection.selection,
        row,
        col
      );
      selection.setSelection(result.selection);
      if (result.drop)
        drop(
          result.drop.piece,
          result.drop.from?.[0],
          result.drop.from?.[1],
          row,
          col,
          result.drop.from === null
        );
    },
    [snapshot, selection, drop]
  );
  return { snapshot, selection, drop, remove, selectSquare };
}
