import { afterEach, type TestContext } from 'node:test';

import { actSync } from '@tests/support/dom';
import { restoreStubs } from '@tests/support/globals';
import { resetEnv, storage } from '@tests/support/uiStateEnv';

afterEach(() => {
  restoreStubs();
  resetEnv();
});

export function fakeTimers(t: TestContext) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 0 });
  return t.mock.timers;
}

export function advance(t: TestContext, ms: number) {
  actSync(() => t.mock.timers.tick(ms));
}

export function failingStorage(error: Error): Storage {
  return {
    ...storage,
    getItem: storage.getItem,
    setItem: () => {
      throw error;
    }
  };
}
