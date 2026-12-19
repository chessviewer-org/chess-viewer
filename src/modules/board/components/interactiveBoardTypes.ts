import type { SquarePattern } from '@chessviewer-org/chess-viewer';

import type { BoardArrow } from '@/lib/engines/core/arrows';
import type { BoardCell } from '@/lib/types';

export type BoardTool = 'erase' | 'highlight' | 'arrow';

export interface BoardKeyboardApi {
  pickUpFromPalette: (piece: BoardCell) => void;
  clearHeld: () => void;
  clearMarks: () => void;
  focus: () => void;
}

export interface InteractiveBoardProps {
  board: BoardCell[][];
  lightSquare: string;
  darkSquare: string;
  pieceImages: Record<string, HTMLImageElement | null>;
  flipped: boolean;
  drawingEnabled?: boolean;
  squarePattern?: SquarePattern;
  onPieceDrop?: (
    piece: BoardCell,
    fromRow: number | undefined,
    fromCol: number | undefined,
    toRow: number,
    toCol: number,
    isFromPalette: boolean
  ) => void;
  onSquareSelect?: ((row: number, col: number) => void) | undefined;
  selectedSquare?: readonly [number, number] | null | undefined;
  tool?: BoardTool | null | undefined;
  onMarksChange?: ((count: number) => void) | undefined;
  arrows?: readonly BoardArrow[] | undefined;
  destinations?:
    | ReadonlyArray<{ to: [number, number]; capture: boolean }>
    | undefined;
  onPieceRemove?: ((row: number, col: number) => void) | undefined;
  onKeyboardApi?: ((api: BoardKeyboardApi) => void) | undefined;
  onKeyboardInteraction?: (() => void) | undefined;
}
