import type { BoardAnimation } from '@/engines/animation';
import type { ChessBoard } from '@/shared/types';

export type AnalysisStatus =
  | 'idle'
  | 'loading'
  | 'running'
  | 'complete'
  | 'stopped'
  | 'timeout'
  | 'error';

export interface PreviewMove {
  text: string;
  board: ChessBoard;
  fen?: string;
  animation?: BoardAnimation;
}

export interface SolutionVariation {
  id: number;
  text: string;
  moves: PreviewMove[];
}

export interface SolutionLine {
  id: number;
  score?: string;
  twin?: string;
  key: string;
  moves: PreviewMove[];
  variations: SolutionVariation[];
}

export type Notify = (
  message: string,
  type: 'error' | 'info' | 'warning'
) => void;
