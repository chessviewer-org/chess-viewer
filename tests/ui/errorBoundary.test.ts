import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import { ErrorBoundary, ErrorFallback } from '@/ui/ErrorBoundary';

import {
  cleanup,
  render,
  screen,
  user,
  visitPath
} from '@tests/support/domEnvironment';
import { captureConsole } from '@tests/support/globals';

function reportUrl() {
  const link = screen.getByRole('link', { name: 'Report on GitHub' });
  return new URL(link.getAttribute('href')!);
}

describe('error boundary', () => {
  afterEach(cleanup);

  test('renders its children while nothing fails', () => {
    const { container } = render(h(ErrorBoundary, null, h('p', null, 'Board')));
    assert.equal(container.textContent, 'Board');
  });

  test('replaces a crashed tree with a recovery page and logs the cause', (t) => {
    const errors = captureConsole(t, 'error');
    const Crash = () => {
      throw new TypeError('no board');
    };
    render(h(ErrorBoundary, null, h(Crash, null)));
    assert.equal(
      screen.getByRole('heading', { name: 'Something went wrong' }).localName,
      'h1'
    );
    assert.equal(screen.getAllByRole('alert').length, 1);
    assert.equal(errors().length, 1);
    assert.match(
      errors()[0]!,
      /^ErrorBoundary caught an error: TypeError: no board/
    );
  });

  test('prepares an issue with the page and a shortened message only', () => {
    visitPath('/latex?secret=1');
    render(h(ErrorFallback, { error: new RangeError('x'.repeat(400)) }));
    const url = reportUrl();
    assert.equal(
      url.origin + url.pathname,
      'https://github.com/chessviewer-org/chess-viewer/issues/new'
    );
    assert.equal(url.searchParams.get('title'), 'Unexpected error on /latex');
    const body = url.searchParams.get('body')!;
    assert.ok(body.includes(`\`\`\`\nRangeError: ${'x'.repeat(288)}\n\`\`\``));
    assert.ok(body.includes('Page: /latex\n'));
    assert.ok(!url.href.includes('secret'));
  });

  test('describes a thrown value that is not an error', () => {
    render(h(ErrorFallback, { error: 'offline' }));
    assert.ok(reportUrl().searchParams.get('body')!.includes('```\noffline\n'));
  });

  test('reloads the page on request', (t) => {
    const reload = t.mock.method(window.location, 'reload', () => {});
    render(h(ErrorFallback, { error: null }));
    user.click(screen.getByRole('button', { name: 'Reload page' }));
    assert.equal(reload.mock.callCount(), 1);
  });
});
