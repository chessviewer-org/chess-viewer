import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import styles from '@/components/features/ColorPicker/styles/piece-grid.module.scss';
import { usePagination } from '@/shared/hooks/usePagination';
import type { PieceSet } from '@/shared/types';
import { Pagination } from '@/shared/ui/Pagination/Pagination';
import { pieceSrc } from '@/shared/utils/pieceSources';

const DEFAULT_PIECE_ROWS = 2;
const DEFAULT_COLS = 4;
const SM_COLS = 6;

function renderedColumns(grid: HTMLElement): number {
  return getComputedStyle(grid).gridTemplateColumns.split(' ').length;
}

function slotTier(slot: number, rows: number): 'lg' | 'sm' | undefined {
  if (slot >= SM_COLS * rows) return 'lg';
  if (slot >= DEFAULT_COLS * rows) return 'sm';
  return undefined;
}

export interface PieceGridSharedProps {
  sets: PieceSet[];

  resetKey: string;
  pieceStyle: string;
  onSelect: (id: string) => void;

  rows?: number;
}

function PieceGridSharedComponent({
  sets,
  resetKey,
  pieceStyle,
  onSelect,
  rows = DEFAULT_PIECE_ROWS
}: PieceGridSharedProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(DEFAULT_COLS);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const update = () => setCols(renderedColumns(grid));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(grid);
    return () => observer.disconnect();
  }, []);

  const perPage = cols * rows;
  const { page, pageCount, goTo, next, prev, swipeHandlers } = usePagination(
    sets.length,
    perPage
  );

  useEffect(() => {
    goTo(0);
  }, [resetKey, goTo]);

  const pageSets = sets.slice(page * perPage, (page + 1) * perPage);
  const placeholderCount = perPage - pageSets.length;

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        next();
        e.preventDefault();
      } else if (e.key === 'ArrowLeft') {
        prev();
        e.preventDefault();
      }
    },
    [next, prev]
  );

  const showPager = pageCount > 1;

  return (
    <div className={styles['root']}>
      <div
        role="toolbar"
        aria-label="Piece set, use left and right arrow keys to page"
        tabIndex={0}
        onKeyDown={onKeyDown}
        {...swipeHandlers}
        className={styles['viewport']}
      >
        <div ref={gridRef} className={styles['grid']}>
          {pageSets.map((set, index) => (
            <button
              key={set.id}
              type="button"
              onClick={() => onSelect(set.id)}
              onMouseDown={(e) => e.preventDefault()}
              aria-pressed={pieceStyle === set.id}
              aria-label={set.name}
              className={`${styles['slot']} ${styles['option']}`}
              data-tier={slotTier(index, rows)}
            >
              <img
                src={pieceSrc(`/piece/${set.id}/wN.svg`)}
                alt={set.name}
                width={44}
                height={44}
                className={styles['preview']}
              />
              <span className={styles['name']}>{set.name}</span>
            </button>
          ))}
          {Array.from({ length: placeholderCount }, (_, i) => (
            <div
              key={`ph-${i}`}
              aria-hidden="true"
              className={`${styles['slot']} ${styles['placeholder']}`}
              data-tier={slotTier(pageSets.length + i, rows)}
            >
              <div className={styles['previewSpacer']} />
              <span className={styles['spacerName']}>&nbsp;</span>
            </div>
          ))}
        </div>
      </div>

      {showPager && (
        <Pagination
          page={page}
          pageCount={pageCount}
          onChange={goTo}
          label="Piece set pages"
        />
      )}
    </div>
  );
}

export const PieceGridShared = memo(PieceGridSharedComponent);
PieceGridShared.displayName = 'PieceGridShared';
