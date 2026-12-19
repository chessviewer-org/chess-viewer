import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { useGridColumns } from '@/modules/fairy/hooks/useGridColumns';

import { actSync, renderHook } from '@tests/support/dom';
import { stubGlobal } from '@tests/support/globals';

import '@tests/support/appDataFixtures';

describe('grid columns', () => {
  const noElement = { current: null };
  type ResizeEntry = { contentRect: { width: number; height: number } };
  function stubGrid(widths: { clientWidth: number; template: string }) {
    const observers: {
      callback: (entries: ResizeEntry[]) => void;
      observed: unknown[];
      disconnected: number;
    }[] = [];
    const styleReads: string[] = [];
    stubGlobal(
      'ResizeObserver',
      class {
        readonly record = {
          callback: null as unknown as (entries: ResizeEntry[]) => void,
          observed: [] as unknown[],
          disconnected: 0
        };
        constructor(callback: (entries: ResizeEntry[]) => void) {
          this.record.callback = callback;
          observers.push(this.record);
        }
        observe(target: unknown) {
          this.record.observed.push(target);
        }
        disconnect() {
          this.record.disconnected++;
        }
      }
    );
    const grid = { ...widths, clientHeight: 200 };
    stubGlobal('getComputedStyle', (element: typeof grid) => {
      styleReads.push(element.template);
      return { gridTemplateColumns: element.template };
    });
    const ref = { current: grid as unknown as HTMLElement };
    return { grid, ref, observers, styleReads };
  }

  test('the first measurement counts the tracks of the grid template', () => {
    const { grid, ref, observers } = stubGrid({
      clientWidth: 600,
      template: '100px 100px 100px 100px 100px 100px'
    });
    const h = renderHook(() => useGridColumns(ref));
    assert.equal(h.current, 6);
    assert.deepEqual(
      observers.map(({ observed }) => observed),
      [[grid]]
    );
    h.unmount();
  });

  test('an unmeasurable grid keeps the initial column count', () => {
    const { ref } = stubGrid({ clientWidth: 0, template: '1fr 1fr' });
    const h = renderHook(() => useGridColumns(ref, 5));
    assert.equal(h.current, 5);
    h.unmount();
  });

  test('the default initial count is eight', () => {
    const { ref } = stubGrid({ clientWidth: 0, template: '1fr' });
    const h = renderHook(() => useGridColumns(ref));
    assert.equal(h.current, 8);
    h.unmount();
  });

  test('a missing element observes nothing', () => {
    const { observers } = stubGrid({ clientWidth: 600, template: '1fr' });
    const h = renderHook(() => useGridColumns(noElement, 3));
    assert.equal(h.current, 3);
    assert.deepEqual(observers, []);
    h.unmount();
  });

  test('resizes recount columns when either dimension changes and ignore zero widths', () => {
    const { grid, ref, observers, styleReads } = stubGrid({
      clientWidth: 600,
      template: '1fr 1fr 1fr'
    });
    const h = renderHook(() => useGridColumns(ref));
    assert.equal(h.current, 3);
    assert.equal(styleReads.length, 1);
    const resize = (width: number, height: number, template: string) =>
      actSync(() => {
        grid.template = template;
        observers[0]?.callback([{ contentRect: { width, height } }]);
      });
    resize(600, 200, '1fr');
    assert.equal(h.current, 3);
    assert.equal(styleReads.length, 1);
    resize(0, 0, '1fr');
    assert.equal(h.current, 3);
    resize(600, 400, '1fr 1fr');
    assert.equal(h.current, 2);
    resize(300, 400, '1fr');
    assert.equal(h.current, 1);
    assert.equal(styleReads.length, 3);
    actSync(() => observers[0]?.callback([]));
    assert.equal(h.current, 1);
    h.unmount();
  });

  test('unmounting disconnects the observer', () => {
    const { ref, observers } = stubGrid({
      clientWidth: 600,
      template: '1fr'
    });
    const h = renderHook(() => useGridColumns(ref));
    assert.equal(observers[0]?.disconnected, 0);
    h.unmount();
    assert.equal(observers[0]?.disconnected, 1);
  });
});
