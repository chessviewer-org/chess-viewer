import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { useRevealActiveMove } from '@/modules/analysis/tree/view/hooks/useRevealActiveMove';

import { renderHook } from '@tests/support/dom';
import { stubGlobal } from '@tests/support/globals';

import './engineSessionSetup';

describe('useRevealActiveMove', () => {
  interface Geometry {
    scrollTop: number;
    scrollHeight: number;
    clientHeight: number;
    region: { top: number; bottom: number };
    nodes: Record<number, { top: number; bottom: number }>;
  }

  function setup(geometry: Geometry) {
    const observers: Array<{
      callback: () => void;
      observed: unknown[];
      disconnected: number;
    }> = [];
    stubGlobal(
      'ResizeObserver',
      class {
        readonly entry: {
          callback: () => void;
          observed: unknown[];
          disconnected: number;
        } = { callback: () => {}, observed: [], disconnected: 0 };
        constructor(callback: () => void) {
          this.entry.callback = callback;
          observers.push(this.entry);
        }
        observe(target: unknown) {
          this.entry.observed.push(target);
        }
        disconnect() {
          this.entry.disconnected++;
        }
      }
    );
    const element = (id: number) => ({
      getBoundingClientRect: () => geometry.nodes[id]
    });
    const container = {
      scrollTop: geometry.scrollTop,
      get scrollHeight() {
        return geometry.scrollHeight;
      },
      get clientHeight() {
        return geometry.clientHeight;
      },
      getBoundingClientRect: () => geometry.region,
      querySelector: (selector: string) => {
        const id = /^\[data-analysis-node="(\d+)"\]$/.exec(selector)?.[1];
        return id !== undefined && geometry.nodes[Number(id)]
          ? element(Number(id))
          : null;
      },
      querySelectorAll: (selector: string) => {
        if (selector !== '[data-analysis-node]') throw new Error(selector);
        return Object.keys(geometry.nodes).map((id) => element(Number(id)));
      }
    };
    return { container, observers };
  }

  const mount = (container: object, active: boolean, current: number) =>
    renderHook(
      (p: { active: boolean; current: number }) =>
        useRevealActiveMove(
          { current: container as HTMLElement },
          p.active,
          p.current,
          0
        ),
      { active, current }
    );

  const base = {
    scrollHeight: 1000,
    clientHeight: 200,
    region: { top: 100, bottom: 300 }
  };

  test('does nothing while inactive', () => {
    const s = setup({
      ...base,
      scrollTop: 70,
      nodes: { 1: { top: 20, bottom: 60 } }
    });
    const hook = mount(s.container, false, 1);
    assert.equal(s.container.scrollTop, 70);
    assert.equal(s.observers.length, 0);
    hook.unmount();
  });

  test('scrolls to the top for the root node', () => {
    const s = setup({ ...base, scrollTop: 70, nodes: {} });
    const hook = mount(s.container, true, 0);
    assert.equal(s.container.scrollTop, 0);
    hook.unmount();
  });

  test('leaves the scroll position alone when the node is not rendered', () => {
    const s = setup({ ...base, scrollTop: 70, nodes: {} });
    const hook = mount(s.container, true, 5);
    assert.equal(s.container.scrollTop, 70);
    hook.unmount();
  });

  test('brings a move above the viewport to the top', () => {
    const s = setup({
      ...base,
      scrollTop: 200,
      nodes: { 3: { top: 40, bottom: 80 } }
    });
    const hook = mount(s.container, true, 3);
    assert.equal(s.container.scrollTop, 140);
    hook.unmount();
  });

  test('never scrolls above zero for a move near the top', () => {
    const s = setup({
      ...base,
      scrollTop: 10,
      nodes: { 3: { top: 20, bottom: 60 } }
    });
    const hook = mount(s.container, true, 3);
    assert.equal(s.container.scrollTop, 0);
    hook.unmount();
  });

  test('aligns a move below the viewport to the nearest row start', () => {
    const s = setup({
      ...base,
      scrollTop: 0,
      nodes: {
        1: { top: 100, bottom: 140 },
        2: { top: 160, bottom: 200 },
        3: { top: 280, bottom: 340 }
      }
    });
    const hook = mount(s.container, true, 3);
    assert.equal(s.container.scrollTop, 60);
    hook.unmount();
  });

  test('falls back to the move itself when no row start fits', () => {
    const s = setup({
      ...base,
      scrollTop: 0,
      nodes: { 3: { top: 280, bottom: 340 } }
    });
    const hook = mount(s.container, true, 3);
    assert.equal(s.container.scrollTop, 180);
    hook.unmount();
  });

  test('realigns a visible move to a row start within the scroll limit', () => {
    const nodes = {
      1: { top: 90, bottom: 110 },
      2: { top: 130, bottom: 150 },
      3: { top: 150, bottom: 190 }
    };
    const roomy = setup({ ...base, scrollTop: 30, scrollHeight: 700, nodes });
    const roomyHook = mount(roomy.container, true, 3);
    assert.equal(roomy.container.scrollTop, 60);
    roomyHook.unmount();
    const short = setup({ ...base, scrollTop: 30, scrollHeight: 250, nodes });
    const shortHook = mount(short.container, true, 3);
    assert.equal(short.container.scrollTop, 20);
    shortHook.unmount();
  });

  test('keeps a row start that is one pixel above the current offset', () => {
    const s = setup({
      ...base,
      scrollTop: 30,
      nodes: { 1: { top: 99, bottom: 119 }, 3: { top: 150, bottom: 190 } }
    });
    const hook = mount(s.container, true, 3);
    assert.equal(s.container.scrollTop, 29);
    hook.unmount();
  });

  test('a move that touches an edge of the region counts as visible', () => {
    const top = setup({
      ...base,
      scrollTop: 30,
      nodes: { 1: { top: 99, bottom: 100 }, 3: { top: 100, bottom: 140 } }
    });
    const atTop = mount(top.container, true, 3);
    assert.equal(top.container.scrollTop, 29);
    atTop.unmount();
    const bottom = setup({
      ...base,
      scrollTop: 30,
      nodes: {
        1: { top: 99, bottom: 119 },
        2: { top: 120, bottom: 140 },
        3: { top: 260, bottom: 300 }
      }
    });
    const atBottom = mount(bottom.container, true, 3);
    assert.equal(bottom.container.scrollTop, 50);
    atBottom.unmount();
    const end = setup({
      ...base,
      scrollTop: 30,
      scrollHeight: 230,
      nodes: { 3: { top: 260, bottom: 300 } }
    });
    const atEnd = mount(end.container, true, 3);
    assert.equal(end.container.scrollTop, 30);
    atEnd.unmount();
  });

  test('rows are taken in the order they are shown', () => {
    const s = setup({
      ...base,
      scrollTop: 0,
      nodes: {
        1: { top: 200, bottom: 240 },
        2: { top: 160, bottom: 200 },
        3: { top: 280, bottom: 340 },
        4: { top: 120, bottom: 160 }
      }
    });
    const hook = mount(s.container, true, 3);
    assert.equal(s.container.scrollTop, 60);
    hook.unmount();
  });

  test('a row that ends exactly at the edge is enough', () => {
    const s = setup({
      ...base,
      scrollTop: 0,
      nodes: {
        1: { top: 140, bottom: 160 },
        2: { top: 160, bottom: 200 },
        3: { top: 280, bottom: 340 }
      }
    });
    const hook = mount(s.container, true, 3);
    assert.equal(s.container.scrollTop, 40);
    hook.unmount();
  });

  test('a row two pixels above the offset is left behind', () => {
    const s = setup({
      ...base,
      scrollTop: 30,
      nodes: { 1: { top: 98, bottom: 118 }, 3: { top: 150, bottom: 190 } }
    });
    const hook = mount(s.container, true, 3);
    assert.equal(s.container.scrollTop, 80);
    hook.unmount();
  });

  test('the last scroll position is still a row start', () => {
    const s = setup({
      ...base,
      scrollHeight: 280,
      scrollTop: 30,
      nodes: { 1: { top: 80, bottom: 98 }, 3: { top: 150, bottom: 190 } }
    });
    const hook = mount(s.container, true, 3);
    assert.equal(s.container.scrollTop, 80);
    hook.unmount();
  });

  test('at the end of the list the highest row that keeps the move visible wins', () => {
    const nodes = {
      1: { top: 60, bottom: 80 },
      2: { top: 80, bottom: 95 },
      3: { top: 280, bottom: 298 }
    };
    const s = setup({ ...base, scrollHeight: 250, scrollTop: 50, nodes });
    const hook = mount(s.container, true, 3);
    assert.equal(s.container.scrollTop, 50);
    hook.unmount();
    const nearer = setup({
      ...base,
      scrollHeight: 250,
      scrollTop: 50,
      nodes: { ...nodes, 2: { top: 98, bottom: 118 } }
    });
    const nearerHook = mount(nearer.container, true, 3);
    assert.equal(nearer.container.scrollTop, 48);
    nearerHook.unmount();
  });

  test('re-reveals when the container resizes and disconnects on unmount', () => {
    const s = setup({
      ...base,
      scrollTop: 200,
      nodes: { 3: { top: 40, bottom: 80 } }
    });
    const hook = mount(s.container, true, 3);
    assert.deepEqual(s.observers[0]?.observed, [s.container]);
    s.container.scrollTop = 500;
    s.observers[0]?.callback();
    assert.equal(s.container.scrollTop, 440);
    hook.unmount();
    assert.equal(s.observers[0]?.disconnected, 1);
  });

  test('observes again for a new current node and disconnects the previous observer', () => {
    const s = setup({
      ...base,
      scrollTop: 200,
      nodes: { 3: { top: 40, bottom: 80 }, 4: { top: 10, bottom: 50 } }
    });
    const hook = mount(s.container, true, 3);
    hook.rerender({ active: true, current: 4 });
    assert.equal(s.observers.length, 2);
    assert.equal(s.observers[0]?.disconnected, 1);
    assert.equal(s.observers[1]?.disconnected, 0);
    hook.rerender({ active: false, current: 4 });
    assert.equal(s.observers[1]?.disconnected, 1);
    hook.unmount();
  });
});
