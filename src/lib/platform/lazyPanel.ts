import { type ComponentType, createElement, useEffect } from 'react';

import { pageModule } from './pageModule';

const restorers = new Map<string, () => Promise<unknown>>();
const shown = new Set<string>();

export function lazyPanel<Props extends object>(
  name: string,
  loader: () => Promise<ComponentType<Props>>,
  restoreState?: () => Promise<unknown>
) {
  const { Component, load } = pageModule(loader);
  restorers.set(name, () => Promise.all([load(), restoreState?.()]));
  const Panel = (props: Props) => {
    useEffect(() => {
      shown.add(name);
      return () => {
        shown.delete(name);
      };
    }, []);
    return createElement(Component, props);
  };
  return { Component: Panel, load };
}

export const shownPanels = (): string[] => [...shown];

export async function restorePanels(names: readonly string[]): Promise<void> {
  const waiting = new Set(names);
  for (;;) {
    const known = [...waiting].flatMap((name) => {
      const restore = restorers.get(name);
      return restore && waiting.delete(name) ? [restore] : [];
    });
    if (known.length === 0) return;
    await Promise.all(known.map((restore) => restore()));
  }
}
