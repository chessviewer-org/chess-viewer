import { DraggablePiece } from '@/components/interactions/Board';
import type { BoardCell } from '@/shared/types';

import styles from './styles/fairy-catalogue.module.scss';

interface Props {
  piece: BoardCell;
  label: string;
  title: string;
  selected: boolean;
  hasAttributes: boolean;
  image: HTMLImageElement | null;
  onSelect: (piece: BoardCell) => void;
  onKeyboardPick: (piece: BoardCell) => void;
}

export function NamedPieceTile({
  piece,
  label,
  title,
  selected,
  hasAttributes,
  image,
  onSelect,
  onKeyboardPick
}: Props) {
  return (
    <button
      type="button"
      title={title}
      aria-label={label}
      aria-pressed={selected}
      className={styles.tile}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(piece);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          event.stopPropagation();
          onKeyboardPick(piece);
        }
      }}
    >
      {hasAttributes && <span className={styles.badge} aria-hidden="true" />}
      <DraggablePiece
        piece={piece}
        pieceImage={image}
        isFromPalette
        size="100%"
      />
    </button>
  );
}
