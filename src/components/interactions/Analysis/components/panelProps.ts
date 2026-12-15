import type { MoveHistoryProps } from '@/components/interactions/Analysis/tree/view/MoveHistory';
import type { BoardArrow } from '@/engines/core/arrows';
import type { Notify, PreviewMove } from '@/engines/core/types';

export interface BaseAnalysisProps {
  active: boolean;
  rulesEnabled: boolean;
  onRulesChange: (enabled: boolean) => void;
  fen: string;
  id: string;
  onClose: () => void;
  closing: boolean;
  entering: boolean;
  onNotify?: Notify | undefined;
  onPlay: (moves: readonly PreviewMove[], selectedIndex: number) => void;
  history: Omit<MoveHistoryProps, 'active' | 'evaluation'>;
  onArrows: (arrows: readonly BoardArrow[]) => void;
  pieceStyle: string;
  lightSquare: string;
  darkSquare: string;
  flipped: boolean;
}
