import type { ComponentProps, ReactNode } from 'react';

import type { usePagination } from '@/lib/hooks/usePagination';
import { t } from '@/lib/language/translate';
import {
  type PaletteGroup,
  PiecePalette
} from '@/modules/board/PiecePalette/PiecePalette';
import { Pagination } from '@/ui/Pagination/Pagination';

import palette from './styles/fairy-palette.module.scss';

type Pager = ReturnType<typeof usePagination>;

interface Props extends Pick<
  ComponentProps<typeof PiecePalette>,
  'pieceImages' | 'selectedPiece' | 'onSelect' | 'onKeyboardPick'
> {
  id: string;
  hidden: boolean;
  pager: Pager;
  groups: PaletteGroup[];
  markerControls: ReactNode;
  error: string | null | undefined;
}

export function SymbolPages({
  id,
  hidden,
  pager,
  groups,
  markerControls,
  error,
  ...paletteProps
}: Props) {
  const { page, pageCount, goTo, next, prev, swipeHandlers } = pager;
  return (
    <div
      role="tabpanel"
      id={`${id}-symbols-panel`}
      aria-labelledby={`${id}-symbols-tab`}
      hidden={hidden}
      className={palette.symbols}
    >
      <div
        role="toolbar"
        aria-label={
          page === 0
            ? t('White and black pieces')
            : t('Neutral pieces and markers')
        }
        aria-roledescription="carousel"
        tabIndex={0}
        className={palette.pages}
        {...swipeHandlers}
        onKeyDown={(event) => {
          if (
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            event.defaultPrevented
          )
            return;
          const step =
            event.key === 'ArrowRight'
              ? next
              : event.key === 'ArrowLeft'
                ? prev
                : null;
          if (!step) return;
          event.preventDefault();
          event.currentTarget.focus();
          step();
        }}
      >
        <PiecePalette
          fairy
          keyboardEnabled={!hidden}
          groups={groups.slice(page * 2, page * 2 + 2)}
          {...paletteProps}
        />
      </div>
      <div className={palette.footer}>
        <Pagination
          page={page}
          pageCount={pageCount}
          onChange={goTo}
          label={t('Symbol palette pages')}
          className={palette.pager}
        />
        {page === 1 && markerControls}
      </div>
      {error && (
        <p role="alert" className={palette.error}>
          {t('{message}. Reload to try again.', { message: error })}
        </p>
      )}
    </div>
  );
}
