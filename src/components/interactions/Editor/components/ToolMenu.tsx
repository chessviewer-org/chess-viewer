import {
  type KeyboardEvent,
  type RefObject,
  useId,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import { ChevronDown, type LucideIcon } from '@/assets/icons';
import { moveFocus } from '@/components/interactions/Analysis/tree/view/menuNavigation';
import styles from '@/components/interactions/Editor/styles/board-tools.module.scss';
import { useOutsideClick } from '@/shared/hooks/useDOM';
import { useDropdownPlacement } from '@/shared/hooks/useDropdownPlacement';
import selectStyles from '@/shared/ui/styles/custom-select.module.scss';

export interface ToolMenuItem {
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
  const menuId = useId();
  const hostRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [entry, setEntry] = useState<'Home' | 'End' | null>(null);
  const open = !disabled && entry !== null;

  useOutsideClick(hostRef, () => setEntry(null), open);
  useDropdownPlacement(dropdownRef, open, items.length, boundaryRef);
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (entry && menu && !moveFocus(menu, entry)) menu.focus();
  }, [entry]);

  const close = () => {
    setEntry(null);
    triggerRef.current?.focus();
  };

  const onMenuKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (menuRef.current && moveFocus(menuRef.current, event.key))
      event.preventDefault();
  };

  return (
    <div
      ref={hostRef}
      className={`${selectStyles.selectRoot} ${styles.menuHost}`}
      data-open={open}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setEntry(null);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`${selectStyles.selectTrigger} ${
          open
            ? selectStyles.selectTriggerOpen
            : selectStyles.selectTriggerClosed
        } ${styles.menuButton}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        disabled={disabled}
        title={hint}
        onClick={() => setEntry(open ? null : 'Home')}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
          event.preventDefault();
          setEntry(event.key === 'ArrowDown' ? 'Home' : 'End');
        }}
      >
        <span className={selectStyles.selectValue}>
          <Icon className={styles.menuIcon} aria-hidden="true" />
          <span className={styles.label}>{label}</span>
        </span>
        <ChevronDown
          className={`${selectStyles.selectIcon} ${open ? selectStyles.selectIconOpen : ''}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div
          ref={dropdownRef}
          className={`${selectStyles.selectDropdown} ${styles.menuDropdown}`}
          data-state="open"
        >
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={label}
            tabIndex={-1}
            className={selectStyles.selectList}
            onKeyDown={onMenuKeyDown}
          >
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
