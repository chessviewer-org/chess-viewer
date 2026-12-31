import type { ReactNode } from 'react';

import { ChevronDown } from '@/assets/icons';
import { useMenuButton } from '@/lib/hooks/useMenuButton';

import styles from './styles/page-header.module.scss';

interface PageActionMenuItem {
  id: string;
  label: string;
  detail?: string;
  extension?: string;
  icon?: ReactNode;
  disabled?: boolean;
  onSelect: () => void;
}

interface PageActionMenuProps {
  icon: ReactNode;
  label: string;
  hint: string;
  items: readonly PageActionMenuItem[];
  wide?: boolean;
}

export function PageActionMenu({
  icon,
  label,
  hint,
  items,
  wide
}: PageActionMenuProps) {
  const { open, close, dropdownRef, host, trigger, menu } = useMenuButton({
    itemCount: items.length
  });

  return (
    <div {...host} className={styles.menuHost} data-wide={wide || undefined}>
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
            {items.map(
              ({
                id,
                label: name,
                detail,
                extension,
                icon: mark,
                disabled,
                onSelect
              }) => (
                <button
                  key={id}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  className={styles.menuItem}
                  aria-label={extension ? `${name} .${extension}` : name}
                  disabled={disabled}
                  title={detail}
                  onClick={() => {
                    onSelect();
                    close();
                  }}
                >
                  {mark}
                  <span>{name}</span>
                  {extension && ' '}
                  {extension && (
                    <span className={styles.menuExtension} dir="ltr">
                      .{extension}
                    </span>
                  )}
                </button>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
