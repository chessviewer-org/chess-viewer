import { type KeyboardEvent, useCallback, useRef } from 'react';

export function useTabKeyboard(
  tabs: readonly { id: string }[],
  onSelect: (id: string) => void
) {
  const refs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const register = useCallback(
    (id: string) => (el: HTMLButtonElement | null) => {
      if (el) refs.current.set(id, el);
      else refs.current.delete(id);
    },
    []
  );

  const focusTab = useCallback((id: string) => {
    const el = refs.current.get(id);
    if (!el) return;
    el.focus();
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, []);

  const onKeyDown = useCallback(
    (event: KeyboardEvent, currentId: string) => {
      const index = tabs.findIndex((t) => t.id === currentId);
      if (index < 0) return;
      const targets: Record<string, number> = {
        ArrowDown: (index + 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        ArrowUp: (index - 1 + tabs.length) % tabs.length,
        ArrowLeft: (index - 1 + tabs.length) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      };
      const next = tabs[targets[event.key] ?? -1];
      if (!next) return;
      event.preventDefault();
      onSelect(next.id);
      focusTab(next.id);
    },
    [tabs, onSelect, focusTab]
  );

  return { register, onKeyDown };
}
