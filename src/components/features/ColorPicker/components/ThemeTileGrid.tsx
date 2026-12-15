import type { HTMLAttributes } from 'react';

import { Pencil, Plus, Trash2 } from '@/assets/icons';
import styles from '@/components/features/ColorPicker/styles/color-picker.module.scss';

import { Swatch } from './Swatch';
import { isSameColors, type Tile } from './themeTiles';

interface Props {
  tiles: Tile[];
  cols: number;
  lightSquare: string;
  darkSquare: string;
  showAdd: boolean;
  swipeHandlers: HTMLAttributes<HTMLUListElement>;
  onApply: (light: string, dark: string) => void;
  onEdit: (tile: Tile) => void;
  onDelete: (id: number) => void;
  onAdd: () => void;
}

export function ThemeTileGrid({
  tiles,
  cols,
  lightSquare,
  darkSquare,
  showAdd,
  swipeHandlers,
  onApply,
  onEdit,
  onDelete,
  onAdd
}: Props) {
  return (
    <ul
      className={styles['gridContainer']}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      aria-label="Board themes"
      {...swipeHandlers}
    >
      {tiles.map((tile) => (
        <li key={tile.key} className={styles['gridItem']}>
          <Swatch
            light={tile.light}
            dark={tile.dark}
            name={tile.name}
            isSelected={isSameColors(tile, lightSquare, darkSquare)}
            onClick={() => onApply(tile.light, tile.dark)}
          />

          {tile.custom !== undefined && (
            <div className={styles['customActions']}>
              <button
                type="button"
                onClick={() => onEdit(tile)}
                className={`${styles['actionBtn']} ${styles['actionBtnEdit']}`}
                aria-label={`Edit ${tile.name}`}
              >
                <Pencil className={styles['actionIcon']} />
              </button>
              <button
                type="button"
                onClick={() => onDelete(tile.custom!)}
                className={`${styles['actionBtn']} ${styles['actionBtnDelete']}`}
                aria-label={`Delete ${tile.name}`}
              >
                <Trash2 className={styles['actionIcon']} />
              </button>
            </div>
          )}

          <span className={styles['itemLabel']}>{tile.name}</span>
        </li>
      ))}

      {showAdd && (
        <li className={styles['addBtnWrapper']}>
          <button
            type="button"
            onClick={onAdd}
            aria-label="Create a custom theme"
            className={styles['addBtn']}
          >
            <Plus className={styles['addBtnIcon']} />
          </button>
          <span className={styles['addBtnLabel']}>Add</span>
        </li>
      )}
    </ul>
  );
}
