import type { HTMLAttributes } from 'react';

import { Pencil, Plus, Trash2 } from '@/assets/icons';
import { t, tKnown } from '@/lib/language/translate';
import styles from '@/modules/appearance/ColorPicker/styles/color-picker.module.scss';

import { Swatch } from './Swatch';
import { isSameColors, type Tile } from './themeTiles';

const tileName = ({ custom, name }: Tile) =>
  custom === undefined ? tKnown(name) : name;

interface Props {
  tiles: Tile[];
  cols: number;
  lightSquare: string;
  darkSquare: string;
  showAdd: boolean;
  swipeHandlers: HTMLAttributes<HTMLUListElement>;
  onApply: (light: string, dark: string) => void;
  onEdit: (id: number, tile: Tile) => void;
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
      className={styles.gridContainer}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      aria-label={t('Board themes')}
      {...swipeHandlers}
    >
      {tiles.map((tile) => {
        const { custom } = tile;
        return (
          <li key={tile.key} className={styles.gridItem}>
            <Swatch
              light={tile.light}
              dark={tile.dark}
              name={tileName(tile)}
              isSelected={isSameColors(tile, lightSquare, darkSquare)}
              onClick={() => onApply(tile.light, tile.dark)}
            />

            {custom !== undefined && (
              <div className={styles.customActions}>
                <button
                  type="button"
                  onClick={() => onEdit(custom, tile)}
                  className={`${styles.actionBtn} ${styles.actionBtnEdit}`}
                  aria-label={t('Edit {name}', { name: tile.name })}
                >
                  <Pencil className={styles.actionIcon} />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(custom)}
                  className={`${styles.actionBtn} ${styles.actionBtnDelete}`}
                  aria-label={t('Delete {name}', { name: tile.name })}
                >
                  <Trash2 className={styles.actionIcon} />
                </button>
              </div>
            )}

            <span className={styles.itemLabel}>{tileName(tile)}</span>
          </li>
        );
      })}

      {showAdd && (
        <li className={styles.addBtnWrapper}>
          <button
            type="button"
            onClick={onAdd}
            aria-label={t('Create a custom theme')}
            className={styles.addBtn}
          >
            <Plus className={styles.addBtnIcon} />
          </button>
          <span className={styles.addBtnLabel}>{t('Add')}</span>
        </li>
      )}
    </ul>
  );
}
