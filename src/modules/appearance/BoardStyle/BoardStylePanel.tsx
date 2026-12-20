import { memo } from 'react';

import { PIECE_SORT_OPTIONS } from '@/lib/chess/chessConstants';
import {
  BoardThemePicker,
  PieceGridShared
} from '@/modules/appearance/ColorPicker';
import { usePieceSort } from '@/modules/appearance/hooks/usePiece';
import { CustomSelect } from '@/ui/CustomSelect';

import styles from './styles/board-style-panel.module.scss';

export interface BoardStylePanelProps {
  lightSquare: string;
  darkSquare: string;
  pieceStyle: string;
  onApplyTheme: (light: string, dark: string) => void;
  onSelectPiece: (id: string) => void;

  themeRows?: number;

  pieceRows?: number;
}

export const BoardStylePanel = memo(function BoardStylePanel({
  lightSquare,
  darkSquare,
  pieceStyle,
  onApplyTheme,
  onSelectPiece,
  themeRows = 3,
  pieceRows = 2
}: BoardStylePanelProps) {
  const { pieceSort, setPieceSort, sortedPieceSets } = usePieceSort();

  return (
    <div className={styles['panel']}>
      <BoardThemePicker
        lightSquare={lightSquare}
        darkSquare={darkSquare}
        onApply={onApplyTheme}
        maxRows={themeRows}
      />

      <div className={styles['divider']} />

      <div>
        <div className={styles['pieceHeader']}>
          <span className={styles['eyebrow']}>Piece set</span>
          <div className={styles['sort']}>
            <CustomSelect
              value={pieceSort}
              onChange={setPieceSort}
              options={PIECE_SORT_OPTIONS}
              ariaLabel="Sort piece sets"
            />
          </div>
        </div>
        <PieceGridShared
          sets={sortedPieceSets}
          resetKey={pieceSort}
          pieceStyle={pieceStyle}
          onSelect={onSelectPiece}
          rows={pieceRows}
        />
      </div>
    </div>
  );
});

BoardStylePanel.displayName = 'BoardStylePanel';
