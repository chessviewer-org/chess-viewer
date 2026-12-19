import { actSync } from '@tests/support/dom';

import { type TestElement } from './element';
import { type TestNode } from './node';

export const mediaFeatures = new Set<string>();

export const layoutRects = new WeakMap<
  TestNode,
  ReturnType<typeof emptyRect>
>();

export function layout(
  target: TestElement | Element,
  {
    top,
    left,
    width,
    height
  }: Record<'top' | 'left' | 'width' | 'height', number>
) {
  const rect = {
    x: left,
    y: top,
    top,
    left,
    right: left + width,
    bottom: top + height,
    width,
    height
  };
  layoutRects.set(target as TestElement, rect);
  for (const observer of resizeObservers)
    observer.notify(target as TestElement, rect as DOMRectReadOnly);
}

export function emptyRect() {
  return {
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: 0,
    height: 0
  };
}

export class TestObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

type ResizeCallback = (
  entries: Array<{ target: TestNode; contentRect: DOMRectReadOnly }>
) => void;

export const resizeObservers = new Set<TestResizeObserver>();

export class TestResizeObserver {
  private readonly targets = new Set<TestNode>();

  constructor(private readonly callback: ResizeCallback) {}

  observe(target: TestNode) {
    this.targets.add(target);
    resizeObservers.add(this);
  }

  unobserve(target: TestNode) {
    this.targets.delete(target);
  }

  disconnect() {
    this.targets.clear();
    resizeObservers.delete(this);
  }

  notify(target: TestNode, contentRect: DOMRectReadOnly) {
    if (!this.targets.has(target)) return;
    actSync(() => this.callback([{ target, contentRect }]));
  }
}
