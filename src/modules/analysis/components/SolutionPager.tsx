import type { ReactNode } from 'react';

import { ChevronLeft, ChevronRight } from '@/assets/icons';
import { ChevronFirst, ChevronLast } from '@/assets/icons/pageIcons';
import { t } from '@/lib/language/translate';
import styles from '@/modules/analysis/styles/analysis.module.scss';

interface Props {
  page: number;
  perPage: number;
  total: number;
  onChange: (page: number) => void;
}

export function SolutionPager({ page, perPage, total, onChange }: Props) {
  const last = Math.ceil(total / perPage) - 1;
  if (last < 1) return null;
  const first = page * perPage + 1;
  const end = Math.min(total, first + perPage - 1);
  const step = (target: number, label: string, icon: ReactNode) => (
    <button
      type="button"
      disabled={page === Math.min(Math.max(target, 0), last)}
      aria-label={label}
      title={label}
      onClick={() => onChange(target)}
    >
      {icon}
    </button>
  );
  return (
    <nav
      dir="ltr"
      className={styles.solutionPager}
      aria-label={t('Solution pages')}
    >
      {step(0, t('First page'), <ChevronFirst />)}
      {step(page - 1, t('Previous page'), <ChevronLeft />)}
      <output>
        {first === end ? first : `${first}–${end}`} / {total}
      </output>
      {step(page + 1, t('Next page'), <ChevronRight />)}
      {step(last, t('Last page'), <ChevronLast />)}
    </nav>
  );
}
