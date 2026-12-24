import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { createElement as h, useCallback } from 'react';

import { useEscapeKey } from '@/lib/hooks/useKeyboard';
import { DatePicker } from '@/ui/DatePicker/DatePicker';

import { cleanup, render, screen, user } from '@tests/support/domEnvironment';

afterEach(cleanup);

test('Escape closes an open calendar first and only then leaves the page', () => {
  let left = 0;
  function Page() {
    useEscapeKey(useCallback(() => void left++, []));
    return h(DatePicker, { value: undefined, onChange: () => {} });
  }
  const { container } = render(h(Page, {}));
  const trigger = container.querySelector('button')!;
  user.click(trigger);
  const calendar = () => screen.queryByRole('dialog');
  assert.notEqual(calendar(), null);
  user.keyDown(trigger, 'Escape');
  assert.deepEqual([calendar(), left], [null, 0]);
  user.keyDown(trigger, 'Escape');
  assert.equal(left, 1);
});
