import { Fragment } from 'react';

import { Palette, SlidersHorizontal } from '@/assets/icons';
import styles from '@/components/features/ColorPicker/styles/color-picker.module.scss';

export type ThemeTab = 'main' | 'custom';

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
      aria-label="Theme source"
      className={`${styles['tabList']} ${hidden ? styles['tabListHidden'] : ''}`}
    >
      {TABS.map(({ id, label, Icon }, i) => (
        <Fragment key={id}>
          {i === 1 && (
            <span className={styles['tabSeparator']} aria-hidden="true" />
          )}
          <button
            type="button"
            role="tab"
            aria-selected={active === id}
            onClick={() => onSelect(id)}
            className={`${styles['tabBtn']} ${
              active === id ? styles['tabBtnActive'] : styles['tabBtnInactive']
            }`}
          >
            <Icon className={styles['tabIcon']} aria-hidden="true" />
            {label}
          </button>
        </Fragment>
      ))}
    </div>
  );
}
