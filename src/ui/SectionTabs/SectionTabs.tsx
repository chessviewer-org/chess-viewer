import { type ReactNode, useRef } from 'react';

import { sectionPanelId, sectionTabId } from './sectionIds';
import styles from './styles/section-tabs.module.scss';

interface SectionTab<T extends string> {
  id: T;
  label: string;
  badge?: ReactNode;
}

interface SectionTabsProps<T extends string> {
  id: string;
  label: string;
  tabs: ReadonlyArray<SectionTab<T>>;
  value: T;
  onChange: (value: T) => void;
}

export function SectionTabs<T extends string>({
  id,
  label,
  tabs,
  value,
  onChange
}: SectionTabsProps<T>) {
  const buttons = useRef<Partial<Record<T, HTMLButtonElement>>>({});
  return (
    <div role="tablist" aria-label={label} className={styles.tabs}>
      {tabs.map((tab, index) => {
        const active = value === tab.id;
        return (
          <button
            key={tab.id}
            ref={(element) => {
              if (element) buttons.current[tab.id] = element;
              else delete buttons.current[tab.id];
            }}
            id={sectionTabId(id, tab.id)}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={sectionPanelId(id, tab.id)}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => {
              const last = tabs.length - 1;
              const next =
                event.key === 'ArrowRight'
                  ? index === last
                    ? 0
                    : index + 1
                  : event.key === 'ArrowLeft'
                    ? index === 0
                      ? last
                      : index - 1
                    : event.key === 'Home'
                      ? 0
                      : event.key === 'End'
                        ? last
                        : -1;
              const target = tabs[next];
              if (!target) return;
              event.preventDefault();
              onChange(target.id);
              buttons.current[target.id]?.focus();
            }}
            className={styles.tab}
          >
            {tab.label}
            {tab.badge}
          </button>
        );
      })}
    </div>
  );
}

interface TabCountProps {
  value: number;
}

export function TabCount({ value }: TabCountProps) {
  return <span className={styles.count}>{value}</span>;
}

interface TabWarningProps {
  label: string;
}

export function TabWarning({ label }: TabWarningProps) {
  return <span className={styles.warning} role="img" aria-label={label} />;
}
