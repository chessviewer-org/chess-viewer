import { memo, useState } from 'react';

import type { LucideIcon } from '@/assets/icons';

import { useTabKeyboard } from './hooks/useTabKeyboard';
import styles from './styles/page-tabs.module.scss';
import { TabGroupHeader } from './TabGroupHeader';

interface PageTab {
  id: string;
  label: string;
  icon: LucideIcon;
}

export interface PageTabGroup {
  id?: string;
  label?: string;
  icon?: LucideIcon;
  isCollapsible?: boolean;
  items: readonly PageTab[];
}

interface PageTabsProps {
  groups: readonly PageTabGroup[];
  activeId: string;
  onSelect: (id: string) => void;
  ariaLabel?: string;
}

const PageTabs = memo(function PageTabs({
  groups,
  activeId,
  onSelect,
  ariaLabel = 'Sections'
}: PageTabsProps) {
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    () => {
      const initialState: Record<string, boolean> = {};
      groups.forEach((g, idx) => {
        if (g.isCollapsible) {
          const id = g.id || `group-${idx}`;
          const hasActive = g.items.some((t) => t.id === activeId);
          initialState[id] = hasActive;
        }
      });
      return initialState;
    }
  );
  const visibleTabs = groups.flatMap((group, index) =>
    group.isCollapsible && !expandedGroups[group.id || `group-${index}`]
      ? []
      : group.items
  );
  const { register, onKeyDown } = useTabKeyboard(visibleTabs, onSelect);

  return (
    <nav aria-label={ariaLabel} className={styles['tabsNav']}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        aria-orientation="vertical"
        className={styles['tabsList']}
      >
        {groups.map((group, groupIndex) => {
          const groupId = group.id || `group-${groupIndex}`;
          const isCollapsible = !!group.isCollapsible;
          const isExpanded = isCollapsible ? !!expandedGroups[groupId] : true;
          const GroupIcon = group.icon;
          const hasActiveItem = group.items.some((t) => t.id === activeId);

          return (
            <div
              key={groupId}
              className={
                groupIndex > 0
                  ? styles['groupContainer']
                  : styles['groupContainerFirst']
              }
            >
              {group.label && (
                <TabGroupHeader
                  label={group.label}
                  icon={GroupIcon}
                  collapsible={isCollapsible}
                  expanded={isExpanded}
                  hasActiveItem={hasActiveItem}
                  onToggle={() =>
                    setExpandedGroups((p) => ({ ...p, [groupId]: !p[groupId] }))
                  }
                />
              )}

              <div
                className={
                  isCollapsible
                    ? `${styles['groupItemsCollapsible']} ${isExpanded ? '' : styles['groupItemsCollapsed']}`
                    : styles['groupItems']
                }
              >
                {group.items.map(({ id, label, icon: Icon }) => {
                  const isActive = id === activeId;
                  const indentCls = isCollapsible
                    ? styles['tabBtnCollapsible']
                    : styles['tabBtnNormal'];
                  return (
                    <button
                      key={id}
                      ref={register(id)}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => onSelect(id)}
                      onKeyDown={(e) => onKeyDown(e, id)}
                      className={`${styles['tabBtn']} ${indentCls} ${
                        isActive
                          ? styles['tabBtnActive']
                          : styles['tabBtnInactive']
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`${styles['tabIndicator']} ${isActive ? styles['tabIndicatorActive'] : styles['tabIndicatorInactive']}`}
                      />
                      <Icon className={styles['tabIcon']} aria-hidden="true" />
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </nav>
  );
});

PageTabs.displayName = 'PageTabs';
export { PageTabs };
