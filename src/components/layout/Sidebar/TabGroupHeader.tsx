import { ChevronDown, ChevronRight, type LucideIcon } from '@/assets/icons';

import styles from './styles/page-tabs.module.scss';

interface Props {
  label: string;
  icon: LucideIcon | undefined;
  collapsible: boolean;
  expanded: boolean;
  hasActiveItem: boolean;
  onToggle: () => void;
}

export function TabGroupHeader({
  label,
  icon: GroupIcon,
  collapsible,
  expanded,
  hasActiveItem,
  onToggle
}: Props) {
  if (!collapsible)
    return (
      <span aria-hidden="true" className={styles['groupHeading']}>
        {label}
      </span>
    );

  const Chevron = expanded ? ChevronDown : ChevronRight;
  return (
    <button
      type="button"
      aria-expanded={expanded}
      onClick={onToggle}
      className={`${styles['groupToggleBtn']} ${
        hasActiveItem && !expanded
          ? styles['groupToggleActive']
          : styles['groupToggleInactive']
      }`}
    >
      <div className={styles['groupToggleLabel']}>
        {GroupIcon && (
          <GroupIcon className={styles['groupIcon']} aria-hidden="true" />
        )}
        {label}
      </div>
      <Chevron className={styles['groupChevron']} aria-hidden="true" />
    </button>
  );
}
