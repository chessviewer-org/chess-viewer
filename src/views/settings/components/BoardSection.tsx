import { STARTING_FEN } from 'problemist';
import { memo } from 'react';

import { LayoutGrid } from '@/assets/icons';
import { PIECE_SORT_OPTIONS } from '@/lib/chess/chessConstants';
import { t } from '@/lib/language/translate';
import { BoardThemePicker } from '@/modules/appearance/ColorPicker/components/BoardThemePicker';
import { PieceGridShared as PieceGrid } from '@/modules/appearance/ColorPicker/components/PieceGridShared';
import { useBoardAppearance } from '@/modules/appearance/hooks/useBoardAppearance';
import { usePieceSort } from '@/modules/appearance/hooks/usePiece';
import { usePieceImages } from '@/modules/appearance/hooks/usePieceImages';
import { MiniPreview } from '@/modules/board/MiniPreview/MiniPreview';
import { CustomSelect } from '@/ui/CustomSelect';
import styles from '@/views/settings/styles/board-section.module.scss';

import { SettingsBlock, SettingsHeading } from './SettingsParts';

export const BoardSection = memo(function BoardSection() {
  const { lightSquare, darkSquare, pieceStyle, applyTheme, setPieceStyle } =
    useBoardAppearance();
  const { pieceImages, isLoading } = usePieceImages(pieceStyle);
  const { pieceSort, setPieceSort, sortedPieceSets } = usePieceSort();

  return (
    <div className={styles.section}>
      <SettingsHeading
        icon={LayoutGrid}
        title={t('Board Style')}
        description={t(
          'Colours and pieces for the board and your exports. Saved on this device, and synced when signed in.'
        )}
      />

      <SettingsBlock title={t('Square colours')}>
        <div className={styles.colours}>
          <div className={styles.preview}>
            <MiniPreview
              fen={STARTING_FEN}
              lightSquare={lightSquare}
              darkSquare={darkSquare}
              pieceImages={pieceImages}
              piecesLoading={isLoading}
            />
          </div>

          <div className={styles.picker}>
            <BoardThemePicker
              lightSquare={lightSquare}
              darkSquare={darkSquare}
              onApply={applyTheme}
            />
          </div>
        </div>
      </SettingsBlock>

      <SettingsBlock
        title={t('Piece set')}
        action={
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
        }
      >
        <PieceGrid
          sets={sortedPieceSets}
          resetKey={pieceSort}
          pieceStyle={pieceStyle}
          onSelect={setPieceStyle}
        />
      </SettingsBlock>
    </div>
  );
});

BoardSection.displayName = 'BoardSection';
