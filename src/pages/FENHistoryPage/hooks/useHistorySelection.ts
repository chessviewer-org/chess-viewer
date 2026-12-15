import { useCallback, useMemo, useState } from 'react';

export function useHistorySelection(items: readonly { id: number }[]) {
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());

  const selectedIds = useMemo(
    () => new Set(items.filter((i) => selected.has(i.id)).map((i) => i.id)),
    [items, selected]
  );

  const clear = useCallback(() => setSelected(new Set()), []);
  const toggle = useCallback((id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);
  const selectAll = useCallback(
    () => setSelected(new Set(items.map((i) => i.id))),
    [items]
  );

  return {
    selectedIds,
    hasSelection: selected.size > 0,
    clear,
    toggle,
    selectAll
  };
}
