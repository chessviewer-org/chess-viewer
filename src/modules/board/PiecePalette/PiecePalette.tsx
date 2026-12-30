import { memo, useCallback } from 'react';

import { t, tKnown } from '@/lib/language/translate';
import { getPieceKey } from '@/lib/pieces/pieceArtwork';
import type { BoardCell } from '@/lib/types';
import { DraggablePiece } from '@/modules/board/components/DraggablePiece';
import { PALETTE_PIECES } from '@/modules/board/drag/dragDropConstants';
import { classNames } from '@/ui/classNames';

import { usePaletteKeyboard } from './hooks/usePaletteKeyboard';
import styles from './styles/piece-palette.module.scss';

interface PaletteEntry {
  piece: BoardCell;
  name: string;
}

export interface PaletteGroup {
  label: string;
  entries: readonly PaletteEntry[];
}

interface PiecePaletteProps {
  pieceImages: Record<string, HTMLImageElement | null>;
  groups?: readonly PaletteGroup[];
  fairy?: boolean;
  keyboardEnabled?: boolean;
  onKeyboardPick?: ((piece: BoardCell) => void) | undefined;
  selectedPiece?: BoardCell | null | undefined;
  onSelect?: ((piece: BoardCell) => void) | undefined;
}

const STANDARD_GROUPS: readonly PaletteGroup[] = [
  { label: 'White', color: 'w' },
  { label: 'Black', color: 'b' }
].map(({ label, color }) => ({
  label,
  entries: PALETTE_PIECES.filter((p) => p.color === color)
}));

export const PiecePalette = memo(function PiecePalette({
  pieceImages,
  groups = STANDARD_GROUPS,
  fairy = false,
  keyboardEnabled = true,
  onKeyboardPick,
  selectedPiece,
  onSelect
}: PiecePaletteProps) {
  const keyboardPick = usePaletteKeyboard({
    selected: selectedPiece,
    fairy,
    enabled: keyboardEnabled,
    onPick: onKeyboardPick
  });
  const renderPiece = useCallback(
    (p: PaletteEntry) => {
      const imageKey = getPieceKey(p.piece);
      const pieceImage = imageKey ? (pieceImages[imageKey] ?? null) : null;
      const disabled = !pieceImage;
      const isSelected = selectedPiece === p.piece;
      return (
        <button
          key={p.piece}
          type="button"
          disabled={disabled}
          onClick={(e) => {
            e.stopPropagation();
            onSelect?.(p.piece);
          }}
          onKeyDown={(e) => {
            if (disabled) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              keyboardPick(p.piece);
            }
          }}
          aria-label={t('Place {piece}', { piece: tKnown(p.name) })}
          aria-pressed={isSelected}
          title={tKnown(p.name)}
          className={classNames(
            styles.pieceButton,
            isSelected && styles.selected
          )}
        >
          <DraggablePiece
            piece={p.piece}
            pieceImage={pieceImage}
            isFromPalette
          />
        </button>
      );
    },
    [pieceImages, keyboardPick, selectedPiece, onSelect]
  );

  return (
    <div className={styles.root}>
      {groups.map(({ label, entries }) => (
        <div
          key={label}
          role="group"
          aria-label={tKnown(label)}
          className={styles.group}
        >
          {entries.map(renderPiece)}
        </div>
      ))}
    </div>
  );
});
