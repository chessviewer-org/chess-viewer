import { type RefObject, useLayoutEffect, useState } from 'react';

import styles from '@/modules/appearance/ColorPicker/styles/color-picker.module.scss';

const MIN_COLS = 5;
const MAX_COLS = 10;
const TILE_MIN_PX = 50;
const COLUMN_GAP_PX = 12;
const UNMEASURED_WIDTH_PX = 545;

function colsFromWidth(px: number): number {
  const fit = Math.floor((px + COLUMN_GAP_PX) / (TILE_MIN_PX + COLUMN_GAP_PX));
  return Math.min(MAX_COLS, Math.max(MIN_COLS, fit));
}

function gridForWidth(width: number, maxRows: number | undefined) {
  const rows = width < 480 ? 3 : 4;
  return {
    cols: colsFromWidth(width),
    rows: maxRows !== undefined ? Math.min(rows, maxRows) : rows
  };
}

function initialGrid(maxRows: number | undefined) {
  const width = document
    .querySelector(`.${styles.pickerContainer}`)
    ?.getBoundingClientRect().width;
  return gridForWidth(width || UNMEASURED_WIDTH_PX, maxRows);
}

export function useResponsiveGrid(
  ref: RefObject<HTMLElement | null>,
  maxRows: number | undefined
) {
  const [grid, setGrid] = useState(() => initialGrid(maxRows));

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const apply = (width: number) => {
      const next = gridForWidth(width, maxRows);
      setGrid((prev) =>
        prev.cols === next.cols && prev.rows === next.rows ? prev : next
      );
    };
    apply(el.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) => {
      if (entry) apply(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, maxRows]);

  return grid;
}
