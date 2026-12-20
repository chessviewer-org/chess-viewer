import { afterEach } from 'node:test';

import { cleanup } from '@tests/support/domEnvironment';

afterEach(cleanup);

export function recorder<T>() {
  const calls: T[] = [];
  return { calls, record: (value: T) => void calls.push(value) };
}
