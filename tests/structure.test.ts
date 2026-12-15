import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';

import {
  type ModuleKind,
  planModule,
  writePlannedFiles
} from '../scripts/new-module.ts';
import { findStructureViolations } from '../scripts/structure-rules.ts';

const DTS =
  'declare const styles: {\n  readonly root: string;\n};\n\nexport default styles;\n';
const SCSS =
  "@use '@/styles/abstracts' as *;\n\n.root {\n  display: grid;\n  gap: space(2);\n}\n";

const check = (filePath: string, source = '') =>
  findStructureViolations([{ path: filePath, source }]).map((v) => v.rule);

describe('structure rules', () => {
  test('a hook outside a hooks folder is reported', () => {
    assert.deepStrictEqual(
      check('src/pages/Foo/useFoo.ts', 'export function useFoo() {}'),
      ['hook-folder']
    );
  });

  test('a hook inside a hooks folder that exports a hook passes', () => {
    assert.deepStrictEqual(
      check('src/pages/Foo/hooks/useFoo.ts', 'export function useFoo() {}'),
      []
    );
    assert.deepStrictEqual(
      check('src/pages/Foo/hooks/useFoo.ts', 'export const useFoo = () => 1;'),
      []
    );
  });

  test('a hook file that exports no hook is reported', () => {
    assert.deepStrictEqual(
      check('src/pages/Foo/hooks/useFoo.ts', "export * from './other';"),
      ['hook-export']
    );
  });

  test('default exports are limited to route pages', () => {
    const source = 'export default function Foo() {}';
    assert.deepStrictEqual(check('src/pages/Foo/Foo.tsx', source), [
      'named-export'
    ]);
    assert.deepStrictEqual(check('src/pages/Foo/FooPage.tsx', source), []);
  });

  test('declaration files are not checked as code', () => {
    assert.deepStrictEqual(
      check('src/a/styles/x.module.scss.d.ts', 'export default styles;'),
      []
    );
  });

  test('code file names are camelCase or PascalCase without dots or dashes', () => {
    assert.deepStrictEqual(check('src/a/foo-bar.ts'), ['file-name']);
    assert.deepStrictEqual(check('src/a/Foo.types.ts'), [
      'file-name',
      'file-name'
    ]);
    assert.deepStrictEqual(check('src/a/fooBar.ts'), []);
    assert.deepStrictEqual(check('src/a/FooBar.tsx'), []);
  });

  test('a PascalCase .ts file must declare a class', () => {
    assert.deepStrictEqual(check('src/a/Client.ts', 'const a = 1;'), [
      'file-name'
    ]);
    assert.deepStrictEqual(check('src/a/Client.ts', 'class Client {}'), []);
    assert.deepStrictEqual(
      check('src/a/Client.ts', 'export class Client {}'),
      []
    );
  });

  test('css modules live in styles folders with their declaration', () => {
    assert.deepStrictEqual(check('src/a/x.module.scss'), [
      'style-folder',
      'style-types'
    ]);
    assert.deepStrictEqual(
      findStructureViolations([
        { path: 'src/a/styles/x.module.scss', source: '' },
        { path: 'src/a/styles/x.module.scss.d.ts', source: '' }
      ]),
      []
    );
  });

  test('scss names are kebab-case and may be partials', () => {
    assert.deepStrictEqual(check('src/a/styles/_fooBar.scss'), ['file-name']);
    assert.deepStrictEqual(check('src/a/styles/_foo-bar.scss'), []);
  });

  test('test files are camelCase', () => {
    assert.deepStrictEqual(check('tests/ui-state.test.ts'), ['file-name']);
    assert.deepStrictEqual(check('tests/support/ui-env.ts'), ['file-name']);
    assert.deepStrictEqual(check('tests/uiState.test.ts'), []);
    assert.deepStrictEqual(check('tests/support/popeyeRunner.mjs'), []);
  });

  test('violations are reported in path order with their message', () => {
    assert.deepStrictEqual(
      findStructureViolations([
        { path: 'src/b/useB.ts', source: 'export function useB() {}' },
        { path: 'src/a/a-b.ts', source: '' }
      ]),
      [
        {
          path: 'src/a/a-b.ts',
          rule: 'file-name',
          message: 'code files use camelCase or PascalCase names'
        },
        {
          path: 'src/b/useB.ts',
          rule: 'hook-folder',
          message: 'hooks live in a hooks/ folder'
        }
      ]
    );
  });
});

describe('module templates', () => {
  test('a component gets its code, styles and exact declaration', () => {
    assert.deepStrictEqual(
      planModule('component', 'src/components/features/Foo/FooBar'),
      [
        {
          path: 'src/components/features/Foo/FooBar.tsx',
          content:
            "import styles from './styles/foo-bar.module.scss';\n\nexport interface FooBarProps {\n  title: string;\n}\n\nexport function FooBar({ title }: FooBarProps) {\n  return <section className={styles.root}>{title}</section>;\n}\n"
        },
        {
          path: 'src/components/features/Foo/styles/foo-bar.module.scss',
          content: SCSS
        },
        {
          path: 'src/components/features/Foo/styles/foo-bar.module.scss.d.ts',
          content: DTS
        }
      ]
    );
  });

  test('a page has the only allowed default export', () => {
    assert.deepStrictEqual(planModule('page', 'src/pages/FooPage/FooPage')[0], {
      path: 'src/pages/FooPage/FooPage.tsx',
      content:
        "import styles from './styles/foo-page.module.scss';\n\nexport default function FooPage() {\n  return <main className={styles.root} />;\n}\n"
    });
  });

  test('a hook, a util and a test render their templates', () => {
    assert.deepStrictEqual(planModule('hook', 'src/shared/hooks/useFoo'), [
      {
        path: 'src/shared/hooks/useFoo.ts',
        content:
          "import { useState } from 'react';\n\ninterface Options {\n  initialValue: string;\n}\n\nexport function useFoo({ initialValue }: Options) {\n  const [value, setValue] = useState(initialValue);\n  return { value, setValue };\n}\n"
      }
    ]);
    assert.deepStrictEqual(planModule('util', 'src/shared/utils/fooBar'), [
      {
        path: 'src/shared/utils/fooBar.ts',
        content:
          'export function fooBar(input: string): string {\n  return input.trim();\n}\n'
      }
    ]);
    assert.deepStrictEqual(planModule('test', 'fooBar'), [
      {
        path: 'tests/fooBar.test.ts',
        content:
          "import assert from 'node:assert/strict';\nimport { describe, test } from 'node:test';\n\ndescribe('fooBar', () => {\n  test('describe the exact behavior under test', () => {\n    assert.fail('write the exact expected result, then the code');\n  });\n});\n"
      }
    ]);
  });

  const invalid: [ModuleKind, string, string][] = [
    ['component', 'src/a/fooBar', 'a component name must be PascalCase'],
    ['component', '../outside/Foo', 'the target must be a path inside src/'],
    [
      'component',
      'src/../outside/Foo',
      'the target must be a path inside src/'
    ],
    ['component', '/etc/Foo', 'the target must be a path inside src/'],
    ['hook', 'src/a/useFoo', 'a hook must be inside a hooks/ folder'],
    ['hook', 'src/a/hooks/foo', 'a hook name must start with use'],
    ['util', 'src/a/Foo', 'a util name must be camelCase'],
    [
      'page',
      'src/pages/Foo/Foo',
      'a page name must be PascalCase and end in Page'
    ],
    ['page', 'src/a/FooPage', 'a page lives at src/pages/FooPage/FooPage'],
    ['test', '../foo', 'a test name must be camelCase'],
    ['test', 'foo-bar', 'a test name must be camelCase']
  ];
  for (const [kind, target, message] of invalid)
    test(`${kind} ${target} is refused`, () => {
      assert.throws(() => planModule(kind, target), { message });
    });

  test('every generated module follows the structure rules', () => {
    const planned = [
      ...planModule('component', 'src/a/FooBar'),
      ...planModule('page', 'src/pages/FooPage/FooPage'),
      ...planModule('hook', 'src/a/hooks/useFoo'),
      ...planModule('util', 'src/a/fooBar'),
      ...planModule('test', 'fooBar')
    ];
    assert.equal(planned.length, 9);
    assert.deepStrictEqual(
      findStructureViolations(
        planned.map(({ path: filePath, content }) => ({
          path: filePath,
          source: content
        }))
      ),
      []
    );
  });

  test('generated files are written and never overwrite existing work', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'new-module-'));
    try {
      const files = planModule('util', 'src/a/fooBar');
      writePlannedFiles(files, root);
      const written = path.join(root, 'src/a/fooBar.ts');
      assert.equal(readFileSync(written, 'utf8'), files[0]?.content);
      assert.throws(() => writePlannedFiles(files, root), { code: 'EEXIST' });
    } finally {
      rmSync(root, { recursive: true });
    }
  });
});
