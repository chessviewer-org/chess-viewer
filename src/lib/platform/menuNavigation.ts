const ENABLED_ITEM = '[role^="menuitem"]:not(:disabled)';

export function menuItems(menu: HTMLElement): HTMLElement[] {
  return [...menu.querySelectorAll<HTMLElement>(ENABLED_ITEM)].filter(
    (item) => item.closest('[role="menu"]') === menu
  );
}

export function focusFirst(menu: HTMLElement) {
  menuItems(menu)[0]?.focus();
}

export function moveFocus(menu: HTMLElement, key: string): boolean {
  const items = menuItems(menu);
  const count = items.length;
  if (!count) return false;
  const index = items.indexOf(document.activeElement as HTMLElement);
  const targets: Record<string, number> = {
    Home: 0,
    End: count - 1,
    ArrowDown: (index + 1) % count,
    ArrowUp: (index + count - 1) % count
  };
  const next = targets[key];
  if (next === undefined) return false;
  items[next]?.focus();
  return true;
}
