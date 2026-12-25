import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { pathToFileURL } from 'node:url';

import {
  longestFirst,
  readDurations,
  writeDurations
} from '@scripts/test-order';
import { transpile, transpileCached } from '@scripts/test-transform.mjs';

let directory = '';
beforeEach(() => {
  directory = mkdtempSync(path.join(tmpdir(), 'cv-test-cache-'));
});
afterEach(() => rmSync(directory, { recursive: true, force: true }));

describe('transpiled sources', () => {
  const FILE = '/project/src/a.ts';
  const TRANSFORM = pathToFileURL('scripts/test-transform.mjs').href;
  const ONE = 'export const a: number = 1;';
  const TWO = 'export const a: number = 2;';
  const entries = () => readdirSync(directory);
  const cached = (source: string, file = FILE) =>
    transpileCached(file, source, directory);
  const entry = () => path.join(directory, entries()[0]!);

  test('are what the transpiler gives, first and every later time', () => {
    const expected = transpile(FILE, ONE);
    assert.match(expected, /^const a = 1;/);
    assert.equal(cached(ONE), expected);
    assert.equal(cached(ONE), expected);
    assert.equal(entries().length, 1);
  });

  test('are read back instead of being made again', () => {
    cached(ONE);
    const before = readFileSync(entry(), 'utf8');
    cached(ONE);
    assert.equal(readFileSync(entry(), 'utf8'), before);
    assert.ok(before.endsWith(transpile(FILE, ONE)));
  });

  test('follow every change and keep one entry for a file', () => {
    cached(ONE);
    assert.equal(cached(TWO), transpile(FILE, TWO));
    assert.equal(cached(ONE), transpile(FILE, ONE));
    assert.equal(entries().length, 1);
    cached(ONE, '/project/src/b.ts');
    assert.equal(entries().length, 2);
  });

  test('are made again when the entry is damaged', () => {
    const expected = cached(ONE);
    const whole = readFileSync(entry(), 'utf8');
    for (const damaged of [
      whole.replace('a = 1', 'a = 9'),
      whole.slice(0, -5),
      ''
    ]) {
      writeFileSync(entry(), damaged);
      assert.equal(cached(ONE), expected);
      assert.equal(readFileSync(entry(), 'utf8'), whole);
    }
  });

  test('are made without a second thread that could cut a coverage file short', () => {
    const { status } = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        `const { transpile } = await import(${JSON.stringify(TRANSFORM)}); transpile('/a.ts', 'let a: 1');`
      ],
      { env: { ...process.env, NODE_V8_COVERAGE: directory } }
    );
    assert.equal(status, 0);
    assert.equal(entries().length, 1);
  });

  test('know JSX only in tsx files', () => {
    assert.match(cached('export const b = <b />;', '/b.tsx'), /jsx\("b"/);
    assert.throws(() => cached('export const b = <b />;'));
  });
});

describe('the order of the test files', () => {
  test('starts with new files, then the longest ones', () => {
    const files = ['a', 'b', 'c', 'd', 'e'];
    assert.deepEqual(longestFirst(files, { a: 5, c: 90, e: 5 }), [
      'b',
      'd',
      'c',
      'a',
      'e'
    ]);
    assert.deepEqual(files, ['a', 'b', 'c', 'd', 'e']);
  });

  test('remembers what was measured last', () => {
    const file = path.join(directory, 'deep', 'durations.json');
    assert.deepEqual(readDurations(file), {});
    writeDurations(file, { a: 1, b: 2 }, [{ name: 'b', ms: 7.6 }]);
    assert.deepEqual(readDurations(file), { a: 1, b: 8 });
    assert.deepEqual(readdirSync(path.dirname(file)), ['durations.json']);
  });

  test('does without a list it cannot read', () => {
    const file = path.join(directory, 'durations.json');
    for (const [text, expected] of [
      ['{', {}],
      ['null', {}],
      ['{"a":"x","b":3}', { b: 3 }]
    ] as const) {
      writeFileSync(file, text);
      assert.deepEqual(readDurations(file), expected);
    }
  });
});
