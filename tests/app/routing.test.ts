import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createElement as h, type MouseEvent, type ReactNode } from 'react';

import { changeAddress, subscribeToAddress } from '@/lib/routing/address';
import {
  useAddressPath,
  useHistoryState,
  useSearch
} from '@/lib/routing/hooks/useAddress';
import {
  RoutingProvider,
  useNavigate,
  usePath
} from '@/lib/routing/hooks/useRouting';
import { Link } from '@/ui/Link';

import { resetBrowser } from '@tests/support/appHarness';
import { actSync, renderHook, renderHookWithin } from '@tests/support/dom';
import {
  cleanup,
  render,
  screen,
  visitPath
} from '@tests/support/domEnvironment';

beforeEach(resetBrowser);
afterEach(cleanup);

describe('the address', () => {
  test('a new entry is pushed and a replacement replaces', (t) => {
    const push = t.mock.method(window.history, 'pushState');
    const replace = t.mock.method(window.history, 'replaceState');
    changeAddress('/docs');
    changeAddress('/about', { state: { topic: 'faq' } });
    changeAddress('/export', { replace: true });
    assert.deepEqual(
      push.mock.calls.map((call) => call.arguments),
      [
        [null, '', '/docs'],
        [{ topic: 'faq' }, '', '/about']
      ]
    );
    assert.deepEqual(
      replace.mock.calls.map((call) => call.arguments),
      [[null, '', '/export']]
    );
  });

  test('listeners hear own changes and the browser buttons until they leave', () => {
    const heard: string[] = [];
    const leaveFirst = subscribeToAddress(() => heard.push('first'));
    const leaveSecond = subscribeToAddress(() => heard.push('second'));
    changeAddress('/docs');
    assert.deepEqual(heard.splice(0), ['first', 'second']);
    leaveFirst();
    window.dispatchEvent(new Event('popstate'));
    window.dispatchEvent(new Event('hashchange'));
    assert.deepEqual(heard.splice(0), ['second', 'second']);
    leaveSecond();
    changeAddress('/about');
    window.dispatchEvent(new Event('popstate'));
    assert.deepEqual(heard, []);
  });

  test('the browser is watched once, however many listeners there are', (t) => {
    const added = t.mock.method(window, 'addEventListener');
    const removed = t.mock.method(window, 'removeEventListener');
    const types = (method: typeof added | typeof removed) =>
      method.mock.calls.map((call) => call.arguments[0]);
    const leave = [1, 2, 3].map(() => subscribeToAddress(() => {}));
    assert.deepEqual(types(added), ['popstate', 'hashchange']);
    leave.slice(1).forEach((stop) => stop());
    assert.deepEqual(types(removed), []);
    leave[0]?.();
    assert.deepEqual(types(removed), ['popstate', 'hashchange']);
  });

  test('path, query and state are read live', () => {
    const view = renderHook(() => ({
      path: useAddressPath(),
      search: useSearch(),
      state: useHistoryState()
    }));
    const state = { docsTopic: 'dpi' };
    actSync(() => changeAddress('/docs/export?tab=a%26b#dpi', { state }));
    assert.deepEqual(view.current, {
      path: '/docs/export',
      search: '?tab=a%26b',
      state
    });
    view.unmount();
  });
});

describe('routing hooks', () => {
  test('use the address directly without a provider', () => {
    visitPath('/about');
    const view = renderHook(() => [usePath(), useNavigate()] as const);
    assert.deepEqual(view.current, ['/about', changeAddress]);
    actSync(() => view.current[1]('/docs'));
    assert.equal(view.current[0], '/docs');
    view.unmount();
  });

  test('use the path and navigation of the provider', () => {
    const navigate = () => {};
    const Provider = ({ children }: { children: ReactNode }) =>
      h(RoutingProvider, {
        value: { usePath: () => '/loaded', navigate },
        children
      });
    const view = renderHookWithin(Provider, () => [usePath(), useNavigate()]);
    assert.deepEqual(view.current, ['/loaded', navigate]);
    view.unmount();
  });
});

describe('Link', () => {
  const STATE = { docsTopic: 'dpi' };

  function renderLink(onClick?: (event: MouseEvent) => void) {
    const navigations: unknown[][] = [];
    const refs: unknown[] = [];
    render(
      h(
        RoutingProvider,
        {
          value: {
            usePath: () => '/',
            navigate: (...args) => navigations.push(args)
          }
        },
        h(
          Link,
          {
            href: '/docs/export',
            state: STATE,
            className: 'link',
            'aria-current': 'page',
            ref: (element: HTMLAnchorElement | null) => void refs.push(element),
            onClick
          },
          'Export guide'
        )
      )
    );
    const link = screen.getByRole('link', { name: 'Export guide' });
    const click = (init: MouseEventInit = {}) => {
      const event = Object.assign(
        new Event('click', { bubbles: true, cancelable: true }),
        { button: 0, ...init }
      );
      actSync(() => void link.dispatchEvent(event));
      return event.defaultPrevented;
    };
    return { link, refs, navigations, click };
  }

  test('is a real anchor that forwards its attributes and ref', () => {
    const { link, refs } = renderLink();
    assert.equal(link.tagName, 'A');
    assert.equal(link.getAttribute('href'), '/docs/export');
    assert.equal(link.getAttribute('class'), 'link');
    assert.equal(link.getAttribute('aria-current'), 'page');
    assert.equal(link.getAttribute('state'), null);
    assert.deepEqual(refs, [link]);
  });

  test('a plain click navigates inside the app, after its own handler', () => {
    const order: string[] = [];
    const { click, navigations } = renderLink(() => {
      order.push(`handler before ${navigations.length}`);
    });
    assert.equal(click(), true);
    assert.deepEqual(order, ['handler before 0']);
    assert.deepEqual(navigations, [['/docs/export', { state: STATE }]]);
  });

  test('new tab and other special clicks are left to the browser', () => {
    let handled = 0;
    const { click, navigations } = renderLink(() => void handled++);
    for (const init of [
      { ctrlKey: true },
      { metaKey: true },
      { shiftKey: true },
      { altKey: true },
      { button: 1 }
    ])
      assert.equal(click(init), false, JSON.stringify(init));
    assert.equal(handled, 0);
    assert.deepEqual(navigations, []);
  });

  test('a handler can cancel the navigation', () => {
    const { click, navigations } = renderLink((event) =>
      event.preventDefault()
    );
    assert.equal(click(), true);
    assert.deepEqual(navigations, []);
  });
});
