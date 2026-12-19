import {
  type LatexBoardSize,
  type LatexCaptionStyle,
  type LatexDocumentClass,
  type LatexFontSize,
  type LatexOutputMode,
  type LatexPackage,
  type LatexPaperSize
} from '@chessviewer-org/chess-viewer';

import { LATEX_SOLUTION_LIMIT } from '@/modules/latex/latexHandoff';

export const LATEX_STORAGE_KEY = 'cv_latex_project';
export const LATEX_PROJECT_VERSION = 1;

export const TEXT_LIMIT = 500;
export const LONG_TEXT_LIMIT = LATEX_SOLUTION_LIMIT;
export const TITLE_LIMIT = 200;

export interface StudioPosition {
  id: string;
  fen: string;
  flipped: boolean;
  caption: string;
  author: string;
  source: string;
  award: string;
  stipulation: string;
  remark: string;
  dedication: string;
  after: string;
  version: string;
  condition: string;
  twins: string;
  solution: string;
  squares: string;
  rings: string;
  arrows: string;
  squareColor: string;
  ringColor: string;
  arrowColor: string;
  white: string;
  black: string;
  event: string;
  date: string;
  captionStyle: LatexCaptionStyle | null;
}

export interface StudioSettings {
  latexPackage: LatexPackage;
  mode: LatexOutputMode;
  boardSize: LatexBoardSize;
  showCoords: boolean;
  showMover: boolean;
  columns: number;
  documentClass: LatexDocumentClass;
  paper: LatexPaperSize;
  fontSize: LatexFontSize;
  marginMm: number;
  title: string;
  documentAuthor: string;
  numbering: boolean;
  pieceCount: boolean;
  solutions: boolean;
  captionStyle: LatexCaptionStyle;
}

export type BoardPreviewPosition = Pick<
  StudioPosition,
  | 'fen'
  | 'flipped'
  | 'squares'
  | 'rings'
  | 'arrows'
  | 'squareColor'
  | 'ringColor'
  | 'arrowColor'
>;

export interface LatexProject {
  id: string;
  version: typeof LATEX_PROJECT_VERSION;
  positions: StudioPosition[];
  selectedId: string;
  settings: StudioSettings;
}

export interface SkippedPosition {
  id: string;
  index: number;
  reason: string;
}

export interface PositionWarnings {
  squares: string[];
  rings: string[];
  arrows: string[];
}

export interface BuildResult {
  code: string;
  skipped: SkippedPosition[];
  error: string | null;
}

export const DEFAULT_SQUARE_COLOR = '#ffeb3b';
export const DEFAULT_RING_COLOR = '#e8412c';
export const DEFAULT_ARROW_COLOR = '#15781b';

export const DEFAULT_SETTINGS: StudioSettings = {
  latexPackage: 'diagram',
  mode: 'document',
  boardSize: 'normal',
  showCoords: true,
  showMover: true,
  columns: 2,
  documentClass: 'article',
  paper: 'a4',
  fontSize: 11,
  marginMm: 20,
  title: '',
  documentAuthor: '',
  numbering: true,
  pieceCount: true,
  solutions: true,
  captionStyle: 'problem'
};
