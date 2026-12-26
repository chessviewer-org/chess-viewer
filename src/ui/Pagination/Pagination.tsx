import { memo } from 'react';

import { ChevronLeft, ChevronRight } from '@/assets/icons';
import { t } from '@/lib/language/translate';

import { getSlots } from './getSlots';
import styles from './styles/pagination.module.scss';

interface PaginationProps {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  label?: string;
  className?: string;
}

const Pagination = memo(function Pagination({
  page,
  pageCount,
  onChange,
  label = t('Pagination'),
  className = ''
}: PaginationProps) {
  if (pageCount <= 1) return null;

  const goPrev = () => onChange((page - 1 + pageCount) % pageCount);
  const goNext = () => onChange((page + 1) % pageCount);

  return (
    <nav aria-label={label} className={`${styles.root} ${className}`}>
      <button
        type="button"
        onClick={goPrev}
        aria-label={t('Previous page')}
        className={styles.arrow}
      >
        <ChevronLeft aria-hidden="true" />
      </button>

      <div className={styles.slots}>
        {getSlots(page, pageCount).map((slot) =>
          slot.kind === 'ellipsis' ? (
            <span
              key={`ellipsis-${slot.side}`}
              aria-hidden="true"
              className={styles.ellipsis}
            >
              …
            </span>
          ) : (
            <button
              key={slot.page}
              type="button"
              onClick={() => onChange(slot.page)}
              aria-label={t('Page {page} of {total}', {
                page: slot.page + 1,
                total: pageCount
              })}
              aria-current={slot.page === page ? 'page' : undefined}
              className={styles.page}
            >
              <span
                aria-hidden="true"
                className={styles.dot}
                data-tone={slot.tone}
              />
            </button>
          )
        )}
      </div>

      <button
        type="button"
        onClick={goNext}
        aria-label={t('Next page')}
        className={styles.arrow}
      >
        <ChevronRight aria-hidden="true" />
      </button>
    </nav>
  );
});

Pagination.displayName = 'Pagination';
export { Pagination };
