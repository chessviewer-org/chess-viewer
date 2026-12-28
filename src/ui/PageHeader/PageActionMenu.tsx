import type { ReactNode } from 'react';

import { ChevronDown } from '@/assets/icons';
import { useMenuButton } from '@/lib/hooks/useMenuButton';

import styles from './styles/page-header.module.scss';

interface PageActionMenuItem {
  id: string;
  label: string;
  detail: string;
  onSelect: () => void;
}

interface PageActionMenuProps {
  icon: ReactNode;
  label: string;
  hint: string;
  items: readonly PageActionMenuItem[];
}

export function PageActionMenu({
  icon,
  label,
  hint,
  items
}: PageActionMenuProps) {
  const { open, close, dropdownRef, host, trigger, menu } = useMenuButton({
    itemCount: items.length
  });

  return (
    <div {...host} className={styles.menuHost}>
      <button
        {...trigger}
        type="button"
        className={styles.action}
        aria-label={label}
        title={hint}
      >
        {icon}
        <span className={styles.label}>{label}</span>
        <ChevronDown className={styles.menuChevron} aria-hidden="true" />
      </button>
      {open && (
        <div ref={dropdownRef} className={styles.menuDropdown}>
          <div {...menu} aria-label={hint} className={styles.menuList}>
            {items.map(({ id, label: name, detail, onSelect }) => (
              <button
                key={id}
                type="button"
                role="menuitem"
                tabIndex={-1}
                className={styles.menuItem}
                aria-label={`${name} .${id}`}
                title={detail}
                onClick={() => {
                  onSelect();
                  close();
                }}
              >
                <span className={styles.label}>{name}</span>{' '}
                <span className={styles.menuExtension} dir="ltr">
                  .{id}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
