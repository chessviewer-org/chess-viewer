import type { KeyboardEvent } from 'react';

import type { BoardCell } from '@/lib/types';

export interface Cell {
  row: number;
  col: number;
}

export interface HeldPiece {
  piece: BoardCell;
  from: Cell | null;
}

export interface UseBoardKeyboardParams {
  board: BoardCell[][];
  flipped: boolean;
  onPieceDrop?: (
    piece: BoardCell,
    fromRow: number | undefined,
    fromCol: number | undefined,
    toRow: number,
    toCol: number,
    isFromPalette: boolean
  ) => void;
  onPieceRemove?: ((row: number, col: number) => void) | undefined;
  onActivateSquare?: (row: number, col: number) => boolean;
  onInteract?: () => void;
}

export interface UseBoardKeyboardResult {
  cursor: Cell | null;
  heldFrom: Cell | null;
  activeDescendantId: string | undefined;
  announcement: string;
  onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => void;
  onBlur: () => void;
  pickUpFromPalette: (piece: BoardCell) => void;
  clearHeld: () => void;
}
