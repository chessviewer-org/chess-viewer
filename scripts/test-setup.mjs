import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { afterEach, beforeEach } from 'node:test';
import { inspect } from 'node:util';

import { load, resolve } from './test-alias-loader.mjs';

globalThis.__VITE_TEST_ENV__ = {
  DEV: true,
  PROD: false,
  MODE: 'test',
  VITE_SUPABASE_URL: 'https://test.supabase.co',
  VITE_SUPABASE_ANON_KEY: 'test-anon-key'
};

if (typeof globalThis.addEventListener !== 'function') {
  const bus = new EventTarget();
  globalThis.addEventListener = bus.addEventListener.bind(bus);
  globalThis.removeEventListener = bus.removeEventListener.bind(bus);
  globalThis.dispatchEvent = bus.dispatchEvent.bind(bus);
}

function memoryStorage() {
  const values = new Map();
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => void values.delete(key),
    setItem: (key, value) => void values.set(key, String(value))
  };
}

for (const name of ['localStorage', 'sessionStorage'])
  Object.defineProperty(globalThis, name, {
    configurable: true,
    writable: true,
    value: memoryStorage()
  });

const ASSERTION_PREFIX = 'assertions:';
let assertions = 0;
for (const [name, original] of Object.entries(assert)) {
  if (
    typeof original !== 'function' ||
    /^[A-Z]/.test(name) ||
    name === 'strict'
  )
    continue;
  const counted = function (...args) {
    assertions++;
    try {
      return Reflect.apply(original, this, args);
    } catch (error) {
      if (!(error instanceof assert.AssertionError)) throw error;
      if (name === 'ok' && args.length < 2)
        error.message = `The expression evaluated to a falsy value: ${inspect(args[0])}`;
      Error.captureStackTrace(error, counted);
      throw error;
    }
  };
  Object.defineProperty(counted, 'name', { value: name });
  assert[name] = counted;
}

const realSetImmediate = globalThis.setImmediate;
const unexpectedOutput = [];
const leakedErrors = [];
let failedInFile = false;

for (const level of ['warn', 'error']) {
  console[level] = (...args) =>
    unexpectedOutput.push(
      `console.${level}: ${args.map((a) => (typeof a === 'string' ? a : inspect(a))).join(' ')}`
    );
}

for (const event of ['unhandledRejection', 'uncaughtException'])
  process.on(event, (error) =>
    leakedErrors.push(`${event}: ${inspect(error)}`)
  );

const take = (list) => list.splice(0).join('\n');

beforeEach(() => {
  if (failedInFile)
    throw new Error('not run: an earlier test in this file failed');
  assertions = 0;
});

afterEach(async (t) => {
  await new Promise((settle) => realSetImmediate(settle));
  if (assertions > 0) t.diagnostic(`${ASSERTION_PREFIX}${assertions}`);
  if (t.passed === false) {
    if (process.env.CV_MUTATION) process.exit(1);
    failedInFile = true;
    return;
  }
  const problems = [
    [take(leakedErrors), 'leaked an error after it finished'],
    [
      take(unexpectedOutput),
      'wrote unexpected console output; mock it in the test if it is expected'
    ],
    [
      assertions === 0 ? ' ' : '',
      'made no assertions, so it cannot fail and proves nothing'
    ]
  ].filter(([found]) => found);
  if (problems.length === 0) return;
  failedInFile = true;
  throw new Error(
    problems
      .map(
        ([found, reason]) =>
          `"${t.name}" ${reason}${found.trim() ? `:\n${found}` : ''}`
      )
      .join('\n')
  );
});

process.on('exit', () => {
  const outside = [take(unexpectedOutput), take(leakedErrors)].filter(Boolean);
  if (outside.length === 0) return;
  process.stderr.write(`Problems outside any test:\n${outside.join('\n')}\n`);
  process.exitCode = 1;
});

registerHooks({ resolve, load });
