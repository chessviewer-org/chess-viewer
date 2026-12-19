import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { createElement as h } from 'react';

import {
  EngineMessage,
  RetryButton
} from '@/modules/analysis/components/EngineMessages';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

afterEach(cleanup);

describe('engine messages', () => {
  test('progress is a polite status and failures are alerts', () => {
    render(h(EngineMessage, { message: 'Searching depth 12', isError: false }));
    assert.equal(screen.getByRole('status').textContent, 'Searching depth 12');
    assert.equal(screen.queryByRole('alert'), null);
    cleanup();
    render(h(EngineMessage, { message: 'Engine crashed', isError: true }));
    const alert = screen.getByRole('alert');
    assert.equal(alert.textContent, 'Engine crashed');
    assert.equal(alert.getAttribute('class'), 'notice errorNotice');
  });

  test('an empty message renders nothing', () => {
    render(h(EngineMessage, { message: undefined, isError: true }));
    assert.equal(document.body.textContent, '');
  });

  test('retry calls back once per press', () => {
    let retries = 0;
    render(h(RetryButton, { onRetry: () => void retries++ }));
    user.click(screen.getByRole('button', { name: 'Retry' }));
    assert.equal(retries, 1);
  });
});
