import type { BoardArrow } from '@/lib/engines/core/arrows';
import type { Notify, PreviewMove } from '@/lib/engines/core/types';
import type { MoveHistoryProps } from '@/modules/analysis/tree/view/MoveHistory';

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
