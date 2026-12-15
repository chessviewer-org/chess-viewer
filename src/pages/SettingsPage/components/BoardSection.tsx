import { memo } from 'react';

import { LayoutGrid } from '@/assets/icons';
import { MiniPreview } from '@/components/board';
import {
  BoardThemePicker,
  PieceGridShared as PieceGrid
} from '@/components/features/ColorPicker';
import styles from '@/pages/SettingsPage/styles/board-section.module.scss';
import { PIECE_SORT_OPTIONS, STARTING_FEN } from '@/shared/constants';
import { useBoardAppearance } from '@/shared/contexts/BoardAppearanceContext';
import { usePieceSort } from '@/shared/hooks/usePiece';
import { usePieceImages } from '@/shared/hooks/usePieceImages';
import { CustomSelect } from '@/shared/ui/CustomSelect';

import { SettingsBlock, SettingsHeading } from './SettingsParts';

export const BoardSection = memo(function BoardSection() {
  const { lightSquare, darkSquare, pieceStyle, applyTheme, setPieceStyle } =
    useBoardAppearance();
  const { pieceImages, isLoading } = usePieceImages(pieceStyle);
  const { pieceSort, setPieceSort, sortedPieceSets } = usePieceSort();

  return (
    <div className={styles['section']}>
      <SettingsHeading
        icon={LayoutGrid}
        title="Board Style"
        description="Colours and pieces for the board and your exports. Saved on this device, and synced when signed in."
      />

      <SettingsBlock title="Square colours">
        <div className={styles['colours']}>
          <div className={styles['preview']}>
            <MiniPreview
              fen={STARTING_FEN}
              lightSquare={lightSquare}
              darkSquare={darkSquare}
              pieceImages={pieceImages}
              piecesLoading={isLoading}
            />
          </div>

          <div className={styles['picker']}>
            <BoardThemePicker
              lightSquare={lightSquare}
              darkSquare={darkSquare}
              onApply={applyTheme}
            />
          </div>
        </div>
      </SettingsBlock>

      <SettingsBlock
        title="Piece set"
        action={
          <div className={styles['sort']}>
            <CustomSelect
              value={pieceSort}
              onChange={setPieceSort}
              options={PIECE_SORT_OPTIONS}
              ariaLabel="Sort piece sets"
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
