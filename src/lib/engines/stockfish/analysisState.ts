import type { AnalysisStatus, SolutionLine } from '@/lib/engines/core/types';

export interface AnalysisState {
  status: AnalysisStatus;
  lines: SolutionLine[];
  score: string;
  depth: number;
  nodes: number;
  download: number;
  message: string;
  elapsedMs: number;
}

export const EMPTY_ANALYSIS: AnalysisState = {
  status: 'idle',
  lines: [],
  score: '',
  depth: 0,
  nodes: 0,
  download: 0,
  message: '',
  elapsedMs: 0
};
