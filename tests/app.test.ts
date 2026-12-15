import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';

import { navigateWithTransition } from '@/app/routes/navigation';
import { pageModule } from '@/app/routes/pageModule';
import { getSlots } from '@/shared/ui/Pagination/getSlots';
import { pageSwipe } from '@/shared/utils/pageSwipe';
import {
  isSnapshotStylesheet,
  snapshotStylesheets
} from '@/shared/utils/snapshotStyles';

import { restoreStubs, stubGlobal } from './support/globals';

describe('snapshot stylesheets', () => {
  afterEach(restoreStubs);

  test('keeps only local built stylesheets in cascade order without query or fragment', () => {
    const origin = 'https://chess.test';
    const links = [
      {
        rel: 'stylesheet',
        href: `${origin}/static/css/theme.123.css?v=4#theme`
      },
      { rel: 'stylesheet', href: 'https://cdn.test/static/css/external.css' },
      { rel: 'stylesheet', href: `${origin}/static/css/nested/other.css` },
      { rel: 'stylesheet', href: `${origin}/static/css/script.js` },
      { rel: 'preload', href: `${origin}/static/css/unapplied.css` },
      { rel: 'stylesheet', href: `${origin}/static/css/app.456.css?version=2` }
    ];
    stubGlobal('window', { location: { origin } });
    stubGlobal('document', {
      head: {
        querySelectorAll: (selector: string) => {
          assert.equal(selector, 'link[rel="stylesheet"]');
          return links.filter((link) => link.rel === 'stylesheet');
        }
      }
    });

    assert.deepEqual(snapshotStylesheets(), [
      '/static/css/theme.123.css',
      '/static/css/app.456.css'
    ]);
    assert.equal(isSnapshotStylesheet(null), false);
  });
});

describe('navigation', () => {
  afterEach(restoreStubs);

  function browser(animated = true, reduceMotion = false) {
    const events: string[] = [];
    let scrollY = 320;
    stubGlobal('window', {
      location: {
        href: 'https://chess.test/about?tab=faq',
        pathname: '/about'
      },
      scrollTo: (x: number, y: number) => {
        assert.equal(x, 0);
        scrollY = y;
        events.push('scroll');
      },
      localStorage: { getItem: () => (reduceMotion ? '"reduce"' : null) },
      matchMedia: () => ({ matches: false })
    });
    stubGlobal(
      'document',
      animated
        ? {
            startViewTransition: (commit: () => void) => {
              events.push('snapshot');
              commit();
            }
          }
        : {}
    );
    return { events, scrollY: () => scrollY };
  }

  test('page navigation resets scroll before destination layout runs', () => {
    const state = browser();
    navigateWithTransition(
      (to, options) => {
        assert.equal(to, '/fairy-chess');
        assert.deepEqual(options, { replace: true });
        assert.equal(state.scrollY(), 0);
        state.events.push('navigate');
      },
      '/fairy-chess',
      { replace: true }
    );
    assert.deepEqual(state.events, ['snapshot', 'scroll', 'navigate']);
  });

  test('navigation commits immediately without the View Transitions API', () => {
    const state = browser(false);
    navigateWithTransition(() => state.events.push('navigate'), '/', undefined);
    assert.deepEqual(state.events, ['scroll', 'navigate']);
  });

  test('reduced motion bypasses snapshots while still resetting scroll first', () => {
    const state = browser(true, true);
    navigateWithTransition(
      () => {
        assert.equal(state.scrollY(), 0);
        state.events.push('navigate');
      },
      '/latex',
      undefined
    );
    assert.deepEqual(state.events, ['scroll', 'navigate']);
  });

  test('query and fragment changes retain scroll without a page animation', () => {
    const state = browser();
    const destinations: string[] = [];
    for (const to of ['/about?tab=donate', '/about?tab=faq#answer']) {
      navigateWithTransition(
        (destination) => destinations.push(destination),
        to,
        undefined
      );
    }
    assert.deepEqual(destinations, [
      '/about?tab=donate',
      '/about?tab=faq#answer'
    ]);
    assert.equal(state.scrollY(), 320);
    assert.deepEqual(state.events, []);
  });
});

describe('page modules', () => {
  test('a page imports once and renders synchronously after preloading', async () => {
    let calls = 0;
    const Page = () => null;
    const page = pageModule(async () => {
      calls++;
      return { default: Page };
    });
    const first = page.load();
    assert.equal(page.load(), first);
    await first;
    assert.equal(page.Component().type, Page);
    await page.load();
    assert.equal(calls, 1);
  });

  test('unvisited history destinations suspend on their shared import', async () => {
    const page = pageModule(async () => ({ default: () => null }));
    const pending = page.load();
    assert.throws(
      () => page.Component(),
      (error) => error === pending
    );
    await pending;
    assert.doesNotThrow(() => page.Component());
  });

  test('failed imports reach the error boundary instead of suspending forever', async () => {
    const failure = new Error('Chunk unavailable');
    const page = pageModule(async () => {
      throw failure;
    });
    await assert.rejects(page.load(), failure);
    assert.throws(() => page.Component(), failure);
  });

  test('resetting the error boundary retries a failed page import', async () => {
    const failure = new Error('Temporary network failure');
    let calls = 0;
    const page = pageModule(async () => {
      if (++calls === 1) throw failure;
      return { default: () => null };
    });
    await assert.rejects(page.load(), failure);
    assert.throws(() => page.Component(), failure);
    const retry = page.load();
    assert.throws(
      () => page.Component(),
      (error) => error === retry
    );
    await retry;
    assert.doesNotThrow(() => page.Component());
    assert.equal(calls, 2);
  });
});

describe('page swipe', () => {
  test('phone swipes go forward to the left and back to the right', () => {
    assert.equal(pageSwipe({ x: 260, y: 420 }, { x: 80, y: 428 }), 1);
    assert.equal(pageSwipe({ x: 80, y: 428 }, { x: 260, y: 420 }), -1);
  });

  test('taps, small movements and vertical or diagonal page scrolling do not page', () => {
    for (const end of [
      { x: 100, y: 100 },
      { x: 139, y: 101 },
      { x: 170, y: 280 },
      { x: 60, y: 60 }
    ]) {
      assert.equal(pageSwipe({ x: 100, y: 100 }, end), 0);
    }
  });

  test('40px is the deliberate swipe threshold in either direction', () => {
    assert.equal(pageSwipe({ x: 100, y: 100 }, { x: 60, y: 100 }), 1);
    assert.equal(pageSwipe({ x: 100, y: 100 }, { x: 140, y: 100 }), -1);
  });
});

describe('pagination', () => {
  const labels = (page: number, count: number) =>
    getSlots(page, count).map((s) => (s.kind === 'dot' ? s.page + 1 : '…'));

  test('short pagers show every page, long pagers retain the first and last two', () => {
    assert.deepEqual(labels(0, 2), [1, 2]);
    assert.deepEqual(labels(0, 4), [1, 2, 3, 4]);
    assert.deepEqual(labels(0, 12), [1, 2, '…', 11, 12]);
    assert.deepEqual(labels(11, 12), [1, 2, '…', 11, 12]);
  });

  test('a middle active page occupies one centre dot between ellipses', () => {
    assert.deepEqual(labels(5, 12), [1, 2, '…', 6, '…', 11, 12]);
    assert.deepEqual(labels(2, 12), [1, 2, '…', 3, '…', 11, 12]);
    assert.deepEqual(labels(9, 12), [1, 2, '…', 10, '…', 11, 12]);
  });

  test('every valid page remains active exactly once with at most four edge dots plus the current middle page', () => {
    for (let count = 1; count <= 40; count++)
      for (let page = 0; page < count; page++) {
        const dots = getSlots(page, count).filter((s) => s.kind === 'dot');
        assert.equal(dots.filter((s) => s.tone === 'active').length, 1);
        assert.equal(dots.find((s) => s.tone === 'active')?.page, page);
        assert.ok(dots.length <= 5);
        assert.equal(new Set(dots.map((s) => s.page)).size, dots.length);
      }
  });
});
