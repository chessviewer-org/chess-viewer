import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, test, type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';

import { renderReport, renderTable } from '@scripts/test-report.ts';

const SUITE = {
  name: 'tests/a.test.ts',
  tests: 3,
  failed: 1,
  skipped: 0,
  todo: 0,
  assertions: 1234,
  ms: 1500
};

describe('test report', () => {
  test('a table sizes columns to their content and aligns numbers right', () => {
    assert.equal(
      renderTable('Title', ['Name', 'N'], [['a', '10']], ['Total', '10']),
      [
        'Title',
        '┌───────┬────┐',
        '│ Name  │  N │',
        '├───────┼────┤',
        '│ a     │ 10 │',
        '├───────┼────┤',
        '│ Total │ 10 │',
        '└───────┴────┘'
      ].join('\n')
    );
  });

  test('suites distinguish passed, failed, skipped and todo counts', () => {
    assert.equal(
      renderReport({
        suites: [
          SUITE,
          { ...SUITE, name: 'tests/b.test.ts', failed: 0, skipped: 1, todo: 1 }
        ],
        areas: [],
        gates: [],
        slowest: [],
        stoppedEarly: false
      }),
      [
        'Test suites',
        '┌─────────────────┬───────┬────────┬────────┬─────────┬──────┬────────────┬───────┐',
        '│ Suite           │ Tests │ Passed │ Failed │ Skipped │ Todo │ Assertions │  Time │',
        '├─────────────────┼───────┼────────┼────────┼─────────┼──────┼────────────┼───────┤',
        '│ tests/a.test.ts │     3 │      2 │      1 │       0 │    0 │      1,234 │ 1.50s │',
        '│ tests/b.test.ts │     3 │      1 │      0 │       1 │    1 │      1,234 │ 1.50s │',
        '├─────────────────┼───────┼────────┼────────┼─────────┼──────┼────────────┼───────┤',
        '│ Total (2)       │     6 │      3 │      1 │       1 │    1 │      2,468 │ 3.00s │',
        '└─────────────────┴───────┴────────┴────────┴─────────┴──────┴────────────┴───────┘'
      ].join('\n')
    );
  });

  test('coverage, gates and slowest tests are reported with their status', () => {
    const report = renderReport({
      suites: [],
      areas: [{ name: 'src/app', files: 2, line: 91.5, branch: 80, fn: 100 }],
      gates: [
        { name: 'line', actual: '91.50%', required: '>= 92%', passed: false },
        { name: 'branch', actual: '93.00%', required: '>= 92%', passed: true }
      ],
      slowest: [{ name: 'slow one', ms: 250 }],
      stoppedEarly: false
    });
    assert.deepStrictEqual(report.split('\n\n').slice(1), [
      [
        'Coverage by area',
        '┌─────────┬───────┬────────┬──────────┬───────────┐',
        '│ Area    │ Files │  Lines │ Branches │ Functions │',
        '├─────────┼───────┼────────┼──────────┼───────────┤',
        '│ src/app │     2 │ 91.50% │   80.00% │   100.00% │',
        '└─────────┴───────┴────────┴──────────┴───────────┘'
      ].join('\n'),
      [
        'Quality gates',
        '┌────────┬────────┬──────────┬────────┐',
        '│ Gate   │ Actual │ Required │ Status │',
        '├────────┼────────┼──────────┼────────┤',
        '│ line   │ 91.50% │   >= 92% │   FAIL │',
        '│ branch │ 93.00% │   >= 92% │   PASS │',
        '└────────┴────────┴──────────┴────────┘'
      ].join('\n'),
      [
        'Slowest tests',
        '┌──────────┬───────┐',
        '│ Test     │  Time │',
        '├──────────┼───────┤',
        '│ slow one │ 0.25s │',
        '└──────────┴───────┘'
      ].join('\n')
    ]);
  });

  test('an early stop is stated so partial numbers are not read as complete', () => {
    const report = renderReport({
      suites: [SUITE],
      areas: [],
      gates: [],
      slowest: [],
      stoppedEarly: true
    });
    assert.equal(
      report.split('\n\n').at(-1),
      'Incomplete run. The tables include only the results received before it stopped.'
    );
  });
});

const RUNNER = fileURLToPath(
  new URL('../../scripts/run-tests.mjs', import.meta.url)
);
const IMPORTS =
  "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\n";

function runFixture(t: TestContext, fixtures: Record<string, string>) {
  const cwd = mkdtempSync(path.join(tmpdir(), 'strict-test-runner-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(path.join(cwd, 'tests', 'area'), { recursive: true });
  for (const [name, source] of Object.entries(fixtures)) {
    writeFileSync(path.join(cwd, 'tests', 'area', `${name}.test.ts`), source);
  }
  const env = { ...process.env };
  delete env['NODE_TEST_CONTEXT'];
  delete env['NODE_TEST_WORKER_ID'];
  delete env['NODE_V8_COVERAGE'];
  const result = spawnSync(process.execPath, [RUNNER], {
    cwd,
    env,
    encoding: 'utf8',
    timeout: 10_000
  });
  assert.equal(result.error, undefined);
  return result;
}

describe('strict test runner', () => {
  test('an empty file fails even when a different file has a passing test', (t) => {
    const result = runFixture(t, {
      a: IMPORTS + "test('real test', () => assert.equal(1, 1));",
      empty: 'export {};'
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /✔ real test/);
    assert.match(
      result.stderr,
      /tests\/area\/empty\.test\.ts\n\s+no tests ran in this file/
    );
    assert.doesNotMatch(result.stderr, /│ tests\/area\/empty\.test\.ts/);
  });

  test('an assertion failure reports its source, counts its assertion and stops the run', (t) => {
    const result = runFixture(t, {
      a:
        IMPORTS +
        "test('passes first', () => assert.equal(1, 1));\n" +
        "test('fails next', () => assert.equal(2, 3, 'mismatched total'));\n" +
        "test('must not run', () => { process.stderr.write('ran after failure'); assert.fail(); });",
      z:
        IMPORTS +
        "test('must not run', () => { process.stderr.write('ran another file'); assert.fail(); });"
    });
    assert.equal(result.status, 1);
    assert.match(
      result.stderr,
      /tests\/area\/a\.test\.ts:4 › fails next\n\s+mismatched total/
    );
    assert.match(
      result.stderr,
      /│ tests\/area\/a\.test\.ts\s+│\s+2 │\s+1 │\s+1 │\s+0 │\s+0 │\s+2 │/
    );
    assert.doesNotMatch(
      result.stdout + result.stderr,
      /ran after failure|ran another file/
    );
  });

  test('skipped and todo tests never count as passed', (t) => {
    for (const [directive, label, counts] of [
      [
        'skip',
        'skipped',
        /│ tests\/area\/a\.test\.ts\s+│\s+1 │\s+0 │\s+0 │\s+1 │\s+0 │/
      ],
      [
        'todo',
        'todo',
        /│ tests\/area\/a\.test\.ts\s+│\s+1 │\s+0 │\s+0 │\s+0 │\s+1 │/
      ]
    ] as const) {
      const result = runFixture(t, {
        a:
          IMPORTS +
          `test('deferred case', { ${directive}: true }, () => assert.equal(1, 1));`
      });
      assert.equal(result.status, 1);
      assert.match(result.stderr, new RegExp(`${label} tests are prohibited`));
      assert.match(result.stderr, counts);
    }
  });

  test('a crash before any tests is a file error and retains its diagnostic', (t) => {
    const result = runFixture(t, {
      crash:
        "process.stderr.write('test bootstrap crashed\\n'); process.exit(7);"
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /test bootstrap crashed/);
    assert.match(
      result.stderr,
      /tests\/area\/crash\.test\.ts\n\s+test process failed \(exit code 7\)/
    );
    assert.doesNotMatch(result.stderr, /│ tests\/area\/crash\.test\.ts/);
  });

  test('a successful process exit without a completion report cannot pass', (t) => {
    const result = runFixture(t, {
      a: IMPORTS + "test('reported before exit', () => assert.equal(1, 1));",
      z: 'process.exit(0);'
    });
    assert.equal(result.status, 1);
    assert.match(
      result.stderr,
      /tests\/area\/z\.test\.ts: test process did not report a complete result/
    );
    assert.doesNotMatch(result.stderr, /│ tests\/area\/z\.test\.ts/);
  });
});
