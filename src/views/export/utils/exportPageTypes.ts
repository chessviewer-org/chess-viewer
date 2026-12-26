import type { BoardMarks } from '@/modules/board/boardMarks';

export interface ExportSize {
  boardSize: number;
  exportQuality: number;
}

export interface HomeStateForExport {
  fen: string;
  pieceStyle: string;
  setPieceStyle: (style: string) => void;
  showCoords: boolean;
  setShowCoords: (show: boolean) => void;
  showThinFrame: boolean;
  setShowThinFrame: (show: boolean) => void;
  lightSquare: string;
  setLightSquare: (color: string) => void;
  darkSquare: string;
  setDarkSquare: (color: string) => void;
  flipped: boolean;
  marks: BoardMarks;
  showMarks: boolean;
  setShowMarks: (show: boolean) => void;
}
