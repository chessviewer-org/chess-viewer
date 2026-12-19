import { memo } from 'react';

import { ChevronLeft, ChevronRight } from '@/assets/icons';

import styles from './styles/pager.module.scss';

interface PagerProps {
  page: number;
  pageCount: number;
  label: string;
  onChange: (page: number) => void;
  alwaysVisible?: boolean;
}

export const Pager = memo(function Pager({
  page,
  pageCount,
  label,
  onChange,
  alwaysVisible = false
}: PagerProps) {
  if (!alwaysVisible && pageCount <= 1) return null;
  return (
    <nav aria-label={`${label} pages`} className={styles.pager}>
      <button
        type="button"
        className={styles.button}
        disabled={page === 0}
        aria-label="Previous page"
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft aria-hidden="true" />
      </button>
      <span className={styles.label}>
        Page {page + 1} of {pageCount}
      </span>
      <button
        type="button"
        className={styles.button}
        disabled={page >= pageCount - 1}
        aria-label="Next page"
        onClick={() => onChange(page + 1)}
      >
        <ChevronRight aria-hidden="true" />
      </button>
    </nav>
  );
});
