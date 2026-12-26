import { Fragment } from 'react';

import { t } from '@/lib/language/translate';

import { type PaletteTab, TABS } from './fairyPaletteModel';
import palette from './styles/fairy-palette.module.scss';

interface Props {
  id: string;
  active: PaletteTab;
  onSelect: (tab: PaletteTab) => void;
}

export function PaletteTabs({ id, active, onSelect }: Props) {
  return (
    <div
      role="tablist"
      aria-label={t('Fairy pieces')}
      className={palette.tablist}
    >
      {TABS.map((item, index) => (
        <Fragment key={item.id}>
          {index > 0 && (
            <span className={palette.tabSeparator} aria-hidden="true">
              |
            </span>
          )}
          <button
            type="button"
            role="tab"
            id={`${id}-${item.id}-tab`}
            aria-controls={`${id}-${item.id}-panel`}
            aria-selected={active === item.id}
            tabIndex={active === item.id ? 0 : -1}
            className={palette.tab}
            onClick={() => onSelect(item.id)}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft')
                return;
              event.preventDefault();
              const next = TABS[(index + 1) % TABS.length];
              if (!next) return;
              onSelect(next.id);
              document.getElementById(`${id}-${next.id}-tab`)?.focus();
            }}
          >
            <span className={palette.tabLabelFull}>{t(item.label)}</span>
            <span className={palette.tabLabelShort}>{t(item.shortLabel)}</span>
          </button>
        </Fragment>
      ))}
    </div>
  );
}
