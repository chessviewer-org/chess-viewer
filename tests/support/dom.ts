import {
  type ComponentChild,
  type ComponentType,
  createElement,
  render
} from 'preact';
import { act } from 'preact/test-utils';
import type { ReactNode } from 'react';

export interface HookHandle<P, R> {
  readonly current: R;
  readonly renders: number;
  rerender: (props: P) => void;
  unmount: () => void;
}

export function hookRoot(): Element {
  return Object.assign(new EventTarget(), {
    childNodes: [],
    firstChild: null,
    namespaceURI: 'http://www.w3.org/1999/xhtml',
    ownerDocument: globalThis.document
  }) as unknown as Element;
}

export function renderHookInside<P, R>(
  wrap: (probe: ComponentChild, props: P) => ComponentChild,
  hook: (props: P) => R,
  props: P
): HookHandle<P, R> {
  const root = hookRoot();
  let current: { value: R } | null = null;
  let renders = 0;
  function Probe({ value }: { value: P }) {
    renders++;
    current = { value: hook(value) };
    return null;
  }
  const mount = (value: P) => {
    void act(() => {
      render(wrap(createElement(Probe, { value }), value), root);
    });
  };
  mount(props);
  return {
    get current() {
      if (current === null) throw new Error('the hook has not rendered');
      return current.value;
    },
    get renders() {
      return renders;
    },
    rerender: mount,
    unmount: () => {
      void act(() => {
        render(null, root);
      });
    }
  };
}

export function renderHook<R>(hook: () => R): HookHandle<void, R>;
export function renderHook<P, R>(
  hook: (props: P) => R,
  props: P
): HookHandle<P, R>;
export function renderHook<P, R>(
  hook: (props: P) => R,
  props?: P
): HookHandle<P, R> {
  return renderHookInside((probe) => probe, hook, props as P);
}

export function renderHookWithin<R>(
  Wrapper: ComponentType<{ children: ReactNode }>,
  hook: () => R
): HookHandle<void, R> {
  return renderHookInside<void, R>(
    (probe) => createElement(Wrapper, null, probe),
    hook,
    undefined
  );
}

export function actSync(callback: () => void): void {
  void act(callback);
}

export async function actAsync(callback: () => Promise<void>): Promise<void> {
  await act(callback);
}
