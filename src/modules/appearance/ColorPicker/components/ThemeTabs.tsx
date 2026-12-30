import { Fragment } from 'react';

import { SlidersHorizontal } from '@/assets/icons';
import { Palette } from '@/assets/icons/pageIcons';
import { t } from '@/lib/language/translate';
import styles from '@/modules/appearance/ColorPicker/styles/color-picker.module.scss';
import { classNames } from '@/ui/classNames';

type ThemeTab = 'main' | 'custom';

const TABS = [
  { id: 'main', label: 'Presets', Icon: Palette },
  { id: 'custom', label: 'Custom', Icon: SlidersHorizontal }
] as const;

interface Props {
  active: ThemeTab;
  hidden: boolean;
  onSelect: (tab: ThemeTab) => void;
}

export function ThemeTabs({ active, hidden, onSelect }: Props) {
  return (
    <div
      role="tablist"
      aria-label={t('Theme source')}
      className={classNames(styles.tabList, hidden && styles.tabListHidden)}
    >
      {TABS.map(({ id, label, Icon }, i) => (
        <Fragment key={id}>
          {i === 1 && (
            <span className={styles.tabSeparator} aria-hidden="true" />
          )}
          <button
            type="button"
            role="tab"
            aria-selected={active === id}
            onClick={() => onSelect(id)}
            className={`${styles.tabBtn} ${
              active === id ? styles.tabBtnActive : styles.tabBtnInactive
            }`}
          >
            <Icon className={styles.tabIcon} aria-hidden="true" />
            {t(label)}
          </button>
        </Fragment>
      ))}
    </div>
  );
}
