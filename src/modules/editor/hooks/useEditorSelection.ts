import { useCallback, useRef, useState } from 'react';

import { useValueChange } from '@/lib/hooks/useValueChange';
import type { BoardCell } from '@/lib/types';
import { type BoardMarks, NO_MARKS } from '@/modules/board/boardMarks';
import type { PieceSelection } from '@/modules/board/clickSelection';
import type { BoardKeyboardApi } from '@/modules/board/components/InteractiveBoard';
import type { BoardTool } from '@/modules/board/components/interactiveBoardTypes';

export function useEditorSelection(fen: string) {
  const [selection, setSelection] = useState<PieceSelection>(null);
  const [tool, setTool] = useState<BoardTool | null>(null);
  const [marks, setMarks] = useState(0);
  const keyboardApi = useRef<BoardKeyboardApi | null>(null);

  const clearHeld = useCallback(() => keyboardApi.current?.clearHeld(), []);
  const clearPointerSelection = useCallback(() => setSelection(null), []);
  const clearSelection = useCallback(() => {
    setSelection(null);
    clearHeld();
  }, [clearHeld]);

  const clearTool = useCallback(() => setTool(null), []);
  const clearMarks = useCallback(() => keyboardApi.current?.clearMarks(), []);
  const readMarks = useCallback(
    () => keyboardApi.current?.readMarks() ?? NO_MARKS,
    []
  );
  const writeMarks = useCallback(
    (next: BoardMarks) => keyboardApi.current?.writeMarks(next),
    []
  );
  const toggleTool = useCallback(
    (next: BoardTool) => {
      clearHeld();
      setSelection(null);
      setTool((current) => (current === next ? null : next));
      if (next === 'arrow' && next !== tool) keyboardApi.current?.focus();
    },
    [clearHeld, tool]
  );

  const registerKeyboardApi = useCallback((api: BoardKeyboardApi) => {
    keyboardApi.current = api;
  }, []);
  const pickFromPalette = useCallback((piece: BoardCell) => {
    setSelection(null);
    setTool(null);
    keyboardApi.current?.pickUpFromPalette(piece);
  }, []);
  const togglePalettePiece = useCallback(
    (piece: BoardCell) => {
      clearHeld();
      setTool(null);
      setSelection((prev) =>
        prev?.source === 'palette' && prev.piece === piece
          ? null
          : { source: 'palette', piece }
      );
    },
    [clearHeld]
  );

  useValueChange(fen, () =>
    setSelection((prev) => (prev?.source === 'board' ? null : prev))
  );

  return {
    selection,
    setSelection,
    tool,
    toggleTool,
    clearTool,
    marks,
    setMarks,
    clearMarks,
    readMarks,
    writeMarks,
    selectedPalettePiece:
      selection?.source === 'palette' ? selection.piece : null,
    selectedSquare: selection?.source === 'board' ? selection.square : null,
    clearHeld,
    clearSelection,
    clearPointerSelection,
    registerKeyboardApi,
    pickFromPalette,
    togglePalettePiece
  };
}
