import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  applyMutant,
  findMutants,
  rankSuites,
  unreachedLines
} from '@scripts/mutations';

const changes = (source: string) =>
  findMutants('sample.ts', source).map((mutant) => applyMutant(source, mutant));

describe('mutants', () => {
  test('swap comparisons, logic, arithmetic, flags and numbers', () => {
    assert.deepEqual(changes('f = a < b && c;'), [
      'f = a <= b && c;',
      'f = a < b || c;'
    ]);
    assert.deepEqual(changes('x = y - 2;'), ['x = y + 2;', 'x = y - (2 + 1);']);
    assert.deepEqual(changes('x = true;'), ['x = false;']);
  });

  test('invert conditions and delete calls', () => {
    assert.deepEqual(changes('if (ready) start();'), [
      'if (!(ready)) start();',
      'if (ready) ;'
    ]);
    assert.deepEqual(changes('v = ok ? a : b;'), ['v = !(ok) ? a : b;']);
  });

  test('leave types, imports and text joining alone', () => {
    assert.deepEqual(
      changes(
        [
          "import a from './1';",
          'type T = 1 | true;',
          'interface I { a: 2 }',
          "const s = 'a' + b + c;"
        ].join('\n')
      ),
      []
    );
  });

  test('report the line of the change', () => {
    assert.deepEqual(findMutants('a.tsx', 'const a = 1;\nb = false;')[1], {
      start: 17,
      end: 22,
      line: 2,
      original: 'false',
      replacement: 'true',
      runsOnLoad: true
    });
  });

  test('tell what runs while the file loads from what runs when called', () => {
    assert.deepEqual(
      findMutants(
        'a.ts',
        'const a = 1;\nconst f = () => 2;\nfunction g() { return 3; }\nh = [4];'
      ).map(({ original, runsOnLoad }) => [original, runsOnLoad]),
      [
        ['1', true],
        ['2', false],
        ['3', false],
        ['4', true]
      ]
    );
  });
});

describe('suite order', () => {
  const graph: Record<string, string[]> = {
    far: ['page'],
    page: ['hook', 'page'],
    hook: ['target'],
    near: ['target'],
    other: ['page2']
  };

  test('nearest importers run first and unrelated suites never', () => {
    assert.deepEqual(
      rankSuites(
        'target',
        ['far', 'other', 'near'],
        (file) => graph[file] ?? []
      ),
      ['near', 'far']
    );
  });
});

test('a coverage report lists the lines each loaded file did not run', () => {
  const report = [
    'TN:',
    'SF:src/a.ts',
    'DA:1,1',
    'DA:2,0',
    'DA:3,12',
    'end_of_record',
    'SF:src/b.ts',
    'DA:3,0',
    'end_of_record'
  ].join('\n');
  assert.deepEqual(
    [...unreachedLines(report)].map(([file, lines]) => [file, [...lines]]),
    [
      ['src/a.ts', [2]],
      ['src/b.ts', [3]]
    ]
  );
});
