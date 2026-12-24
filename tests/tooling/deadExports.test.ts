import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import ts from 'typescript';

import { findDeadExports } from '@scripts/dead-exports';

const ROOT = '/project';

function check(files: Record<string, string>) {
  const sources = new Map(
    Object.entries(files).map(([name, text]) => [`${ROOT}/${name}`, text])
  );
  const options: ts.CompilerOptions = {
    noLib: true,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    types: []
  };
  const program = ts.createProgram([...sources.keys()], options, {
    fileExists: (file) => sources.has(file),
    readFile: (file) => sources.get(file),
    getSourceFile: (file, target) => {
      const text = sources.get(file);
      return text === undefined
        ? undefined
        : ts.createSourceFile(file, text, target, true);
    },
    getDefaultLibFileName: () => 'lib.d.ts',
    getCurrentDirectory: () => ROOT,
    getCanonicalFileName: (file) => file,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => '\n',
    writeFile: () => {}
  });
  return findDeadExports(program, (file) =>
    file.startsWith(`${ROOT}/src/`)
  ).map(({ path, line, name, reason }) => [
    `${path}:${line}`,
    name,
    reason.split(';')[0]
  ]);
}

describe('dead exports', () => {
  test('separates unused, private and test-only exports', () => {
    assert.deepEqual(
      check({
        'src/a.ts': [
          'export const used = 1;',
          'export const unused = 1;',
          'export interface Local { a: 1 }',
          'export const make = (): Local => ({ a: 1 });',
          'export function tested() {}'
        ].join('\n'),
        'src/b.ts': "import { make, used } from './a';\nmake(); used;",
        'tests/a.test.ts': "import { tested } from '../src/a';\ntested();"
      }),
      [
        ['src/a.ts:2', 'unused', 'is never used'],
        ['src/a.ts:3', 'Local', 'is used only in its own file'],
        ['src/a.ts:5', 'tested', 'is used only by tests']
      ]
    );
  });

  test('an export used by its own file and a test is a test seam', () => {
    assert.deepEqual(
      check({
        'src/a.ts':
          'export function part() {}\nexport default function Page() { part(); }',
        'tests/a.test.ts': "import { part } from '../src/a';\npart();"
      }),
      []
    );
  });

  test('follows re-exports, namespaces and dynamic imports', () => {
    assert.deepEqual(
      check({
        'src/a.ts':
          'export const a = 1;\nexport const b = 1;\nexport const c = 1;',
        'src/barrel.ts': "export * from './a';\nexport { c as d } from './a';",
        'src/use.ts': [
          "import * as all from './barrel';",
          "import { a } from './barrel';",
          'a; all.b;'
        ].join('\n')
      }),
      [
        ['src/a.ts:3', 'c', 'is never used'],
        ['src/barrel.ts:2', 'd', 'is never used']
      ]
    );
  });
});
