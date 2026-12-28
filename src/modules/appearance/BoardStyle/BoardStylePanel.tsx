import { memo } from 'react';

import { PIECE_SORT_OPTIONS } from '@/lib/chess/chessConstants';
import { t } from '@/lib/language/translate';
import { BoardThemePicker } from '@/modules/appearance/ColorPicker/components/BoardThemePicker';
import { PieceGridShared } from '@/modules/appearance/ColorPicker/components/PieceGridShared';
import { usePieceSort } from '@/modules/appearance/hooks/usePiece';
import { CustomSelect } from '@/ui/CustomSelect';

import styles from './styles/board-style-panel.module.scss';

interface BoardStylePanelProps {
  lightSquare: string;
  darkSquare: string;
  pieceStyle: string;
  onApplyTheme: (light: string, dark: string) => void;
  onSelectPiece: (id: string) => void;
}

export const BoardStylePanel = memo(function BoardStylePanel({
  lightSquare,
  darkSquare,
  pieceStyle,
  onApplyTheme,
  onSelectPiece
}: BoardStylePanelProps) {
  const { pieceSort, setPieceSort, sortedPieceSets } = usePieceSort();

  return (
    <div className={styles.panel}>
      <BoardThemePicker
        lightSquare={lightSquare}
        darkSquare={darkSquare}
        onApply={onApplyTheme}
        maxRows={3}
      />

      <div className={styles.divider} />

      <div>
        <div className={styles.pieceHeader}>
          <span className={styles.eyebrow}>{t('Piece set')}</span>
          <div className={styles.sort}>
            <CustomSelect
              value={pieceSort}
              onChange={setPieceSort}
              options={PIECE_SORT_OPTIONS.map(({ value, label }) => ({
                value,
                label: t(label)
              }))}
              ariaLabel={t('Sort piece sets')}
            />
          </div>
        </div>
        <PieceGridShared
          sets={sortedPieceSets}
          resetKey={pieceSort}
          pieceStyle={pieceStyle}
          onSelect={onSelectPiece}
        />
      </div>
    </div>
  );
});

BoardStylePanel.displayName = 'BoardStylePanel';
