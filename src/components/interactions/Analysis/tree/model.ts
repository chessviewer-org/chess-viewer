import type { PreviewMove } from '@/engines/core/types';
import type { ChessBoard } from '@/shared/types';
import type { PositionContext } from '@/shared/utils/fenParser';

export interface BoardSnapshot {
  board: ChessBoard;
  metadata: PositionContext;
}

export interface MoveNote {
  kind: 'move' | 'edit' | 'position';
  text: string;
  description: string;
  move?: PreviewMove;
}

export interface AnalysisNode {
  id: number;
  parent: number | null;
  children: number[];
  position: BoardSnapshot;
  note: MoveNote;
  annotation?: MoveAnnotation;
}

export const MOVE_ANNOTATIONS = ['!', '?', '!!', '??', '!?', '?!'] as const;
export type MoveAnnotation = (typeof MOVE_ANNOTATIONS)[number];

export interface AnalysisTree {
  nodes: Record<number, AnalysisNode>;
  current: number;
  nextId: number;
  preferred: Record<number, number>;
}
