export type ExportFormat = 'png' | 'jpeg' | 'svg';
export type BoardSizePreset = 4 | 6 | 8 | 'custom';

export interface ExportState {
  isExporting: boolean;
  progress: number;
  currentFormat: string;
  status: string;
}

export interface PositionSetting {
  pieceStyle?: string;
  boardSize?: number;
  fileName?: string;
  exportQuality?: number;
  showCoords?: boolean;
  showCoordinateBorder?: boolean;
  showThinFrame?: boolean;
  isFlipped?: boolean;
  showCoordinates?: boolean;
  lightSquare?: string;
  darkSquare?: string;
  selectedFormats?: ExportFormat[];
}

export type PositionSettings = Record<string, PositionSetting>;

export interface ExportConfigLike {
  fen: string;
  pieceStyle: string;
  boardSize: number;
  showCoords: boolean;
  showCoordinateBorder: boolean;
  showThinFrame: boolean;
  lightSquare: string;
  darkSquare: string;
  flipped: boolean;
  pieceImages: Record<string, HTMLImageElement>;
  exportQuality: number;
}

export interface AdvancedFENInitialProps {
  pieceStyle?: string;
  boardSize?: number;
  fileName?: string;
  exportQuality?: number;
  showCoords?: boolean;
  showCoordinateBorder?: boolean;
  showThinFrame?: boolean;
  lightSquare?: string;
  darkSquare?: string;
}
