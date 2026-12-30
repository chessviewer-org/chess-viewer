import type { RefObject } from 'react';

import { ChevronDown, type LucideIcon } from '@/assets/icons';
import { useMenuButton } from '@/lib/hooks/useMenuButton';
import styles from '@/modules/editor/styles/board-tools.module.scss';
import { classNames } from '@/ui/classNames';
import selectStyles from '@/ui/styles/custom-select.module.scss';

interface ToolMenuItem {
  id: string;
  label: string;
  hint: string;
  disabled?: boolean;
  onSelect: () => void;
}

interface ToolMenuProps {
  label: string;
  hint: string;
  Icon: LucideIcon;
  items: readonly ToolMenuItem[];
  boundaryRef: RefObject<HTMLElement | null>;
  disabled: boolean;
}

export function ToolMenu({
  label,
  hint,
  Icon,
  items,
  boundaryRef,
  disabled
}: ToolMenuProps) {
  const { open, close, dropdownRef, host, trigger, menu } = useMenuButton({
    itemCount: items.length,
    boundaryRef,
    disabled
  });

  return (
    <div {...host} className={`${selectStyles.selectRoot} ${styles.menuHost}`}>
      <button
        {...trigger}
        type="button"
        className={`${selectStyles.selectTrigger} ${
          open
            ? selectStyles.selectTriggerOpen
            : selectStyles.selectTriggerClosed
        } ${styles.menuButton}`}
        title={hint}
      >
        <span className={selectStyles.selectValue}>
          <Icon className={styles.menuIcon} aria-hidden="true" />
          <span className={styles.label}>{label}</span>
        </span>
        <ChevronDown
          className={classNames(
            selectStyles.selectIcon,
            open && selectStyles.selectIconOpen
          )}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div
          ref={dropdownRef}
          className={`${selectStyles.selectDropdown} ${styles.menuDropdown}`}
          data-state="open"
        >
          <div {...menu} aria-label={label} className={selectStyles.selectList}>
            {items.map(
              ({
                id,
                label: itemLabel,
                hint: itemHint,
                disabled: off,
                onSelect
              }) => (
                <button
                  key={id}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  className={`${selectStyles.selectOption} ${selectStyles.selectOptionUnselected} ${styles.menuItem}`}
                  disabled={off}
                  title={itemHint}
                  onClick={() => {
                    onSelect();
                    close();
                  }}
                >
                  {itemLabel}
                </button>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
