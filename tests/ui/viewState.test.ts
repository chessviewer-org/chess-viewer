import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';

import { usePagination, useStoredPagination } from '@/lib/hooks/usePagination';
import {
  oneOf,
  pageIndex,
  recordOf,
  textValue,
  useViewState
} from '@/lib/hooks/useViewState';
import { whenIdle } from '@/lib/platform/whenIdle';

import { actSync, renderHook } from '@tests/support/dom';
import {
  memoryStorage,
  restoreStubs,
  stubGlobal
} from '@tests/support/globals';

const KEY = 'view-test';

describe('what a page was showing', () => {
  beforeEach(() => stubGlobal('sessionStorage', memoryStorage()));
  afterEach(restoreStubs);

  const mount = () => renderHook(() => useViewState(KEY, '', textValue));

  test('is written at once and read by the next visit', () => {
    const first = mount();
    assert.equal(first.current[0], '');
    assert.equal(sessionStorage.getItem(KEY), null);
    actSync(() => first.current[1]('rook'));
    assert.equal(sessionStorage.getItem(KEY), '"rook"');
    first.unmount();
    const second = mount();
    assert.equal(second.current[0], 'rook');
    actSync(() => second.current[1](''));
    assert.equal(sessionStorage.getItem(KEY), null);
    second.unmount();
  });

  test('works without storage', () => {
    stubGlobal('sessionStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      }
    });
    const hook = mount();
    actSync(() => hook.current[1]('rook'));
    assert.equal(hook.current[0], 'rook');
    hook.unmount();
  });

  test('is checked before it is used', () => {
    assert.deepEqual(
      [2, 0, -1, 1.5, '3', null].map(pageIndex),
      [2, 0, 0, 0, 0, 0]
    );
    assert.deepEqual(['a', 5, null].map(textValue), ['a', '', '']);
    assert.deepEqual(['b', 'c', null].map(oneOf(['a', 'b'], 'a')), [
      'b',
      'a',
      'a'
    ]);
    assert.deepEqual(recordOf({ a: 1 }), { a: 1 });
    assert.deepEqual(recordOf([1]), {});
  });

  test('a page number past the end shows the last page', () => {
    sessionStorage.setItem(KEY, '7');
    for (const [turn, target] of [
      ['next', 0],
      ['prev', 1]
    ] as const) {
      const turned = renderHook(() => useStoredPagination(KEY, 6, 2));
      assert.equal(turned.current.page, 2);
      actSync(() => turned.current[turn]());
      assert.equal(turned.current.page, target);
      turned.unmount();
      sessionStorage.setItem(KEY, '7');
    }
    const pages = renderHook(() => useStoredPagination(KEY, 4, 2));
    assert.deepEqual([pages.current.page, pages.current.pageCount], [1, 2]);
    actSync(() => pages.current.goTo(0));
    assert.equal(pages.current.page, 0);
    actSync(() => pages.current.next());
    assert.equal(sessionStorage.getItem(KEY), '1');
    actSync(() => pages.current.goTo(9));
    assert.equal(sessionStorage.getItem(KEY), '1');
    pages.unmount();
  });

  test('a shorter list keeps its last page when it grows again', () => {
    const pages = renderHook(
      ({ items }: { items: number }) => usePagination(items, 2),
      { items: 10 }
    );
    actSync(() => pages.current.goTo(4));
    pages.rerender({ items: 4 });
    assert.equal(pages.current.page, 1);
    pages.rerender({ items: 10 });
    assert.equal(pages.current.page, 1);
    pages.unmount();
  });
});

describe('idle work', () => {
  afterEach(restoreStubs);

  test('uses the browser queue and can be taken back', () => {
    const queue = new Map<number, () => void>();
    stubGlobal('requestIdleCallback', (run: () => void) => {
      queue.set(7, run);
      return 7;
    });
    stubGlobal('cancelIdleCallback', (id: number) => queue.delete(id));
    const run = () => {};
    const cancel = whenIdle(run);
    assert.equal(queue.get(7), run);
    cancel();
    assert.equal(queue.size, 0);
  });

  test('falls back to a short timer', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    stubGlobal('requestIdleCallback', undefined);
    let runs = 0;
    whenIdle(() => runs++);
    whenIdle(() => (runs += 10))();
    t.mock.timers.tick(99);
    assert.equal(runs, 0);
    t.mock.timers.tick(1);
    assert.equal(runs, 1);
  });
});
