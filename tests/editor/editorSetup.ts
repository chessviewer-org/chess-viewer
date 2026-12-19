import { afterEach } from 'node:test';

import { type HookHandle } from '@tests/support/dom';
import { resetFakeDom } from '@tests/support/editorEnv';
import { restoreStubs } from '@tests/support/globals';

export const KINGS = '8/8/8/8/8/8/8/K6k w - - 0 1';

export const KINGS_AND_QUEEN = 'Q7/8/8/8/8/8/8/K6k w - - 0 1';

export const KINGS_AFTER_KA2 = '8/8/8/8/8/8/K7/7k b - - 1 1';

export const mounted: Pick<HookHandle<never, unknown>, 'unmount'>[] = [];

export function track<T extends Pick<HookHandle<never, unknown>, 'unmount'>>(
  handle: T
): T {
  mounted.push(handle);
  return handle;
}

afterEach(() => {
  for (const handle of mounted.splice(0)) handle.unmount();
  resetFakeDom();
  restoreStubs();
});
