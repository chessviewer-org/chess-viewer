import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';

import {
  type ModuleKind,
  planModule,
  writePlannedFiles
} from '@scripts/new-module.ts';
import {
  findStructureViolations,
  MAX_TEST_LINES
} from '@scripts/structure-rules.ts';

const DTS =
  'declare const styles: {\n  readonly root: string;\n};\n\nexport default styles;\n';
const SCSS =
  "@use '@/styles/abstracts' as *;\n\n.root {\n  display: grid;\n  gap: space(2);\n}\n";

const check = (filePath: string, source = '') =>
  findStructureViolations([{ path: filePath, source }]).map((v) => v.rule);

describe('structure rules', () => {
  test('a hook outside a hooks folder is reported', () => {
    assert.deepStrictEqual(
      check('src/views/foo/useFoo.ts', 'export function useFoo() {}'),
      ['hook-folder']
    );
  });

  test('a hook inside a hooks folder that exports a hook passes', () => {
    assert.deepStrictEqual(
      check('src/views/foo/hooks/useFoo.ts', 'export function useFoo() {}'),
      []
    );
    assert.deepStrictEqual(
      check('src/views/foo/hooks/useFoo.ts', 'export const useFoo = () => 1;'),
      []
    );
  });

  test('a hook file that exports no hook is reported', () => {
    assert.deepStrictEqual(
      check('src/views/foo/hooks/useFoo.ts', 'export const foo = 1;'),
      ['hook-export']
    );
  });

  test('a file that passes on values from another project file is reported', () => {
    for (const source of [
      "export * from './other';",
      "export { a } from '@/lib/a';",
      "export {\n  a,\n  b\n} from '../b';"
    ])
      assert.deepStrictEqual(check('src/lib/x.ts', source), ['re-export']);
    for (const source of [
      "export type { A } from './other';",
      "export { a } from 'problemist';",
      "export { a };\nimport { a } from './other';"
    ])
      assert.deepStrictEqual(check('src/lib/x.ts', source), []);
  });

  test('default exports are limited to route pages', () => {
    const source = 'export default function Foo() {}';
    assert.deepStrictEqual(check('src/views/foo/Foo.tsx', source), [
      'named-export'
    ]);
    assert.deepStrictEqual(check('src/views/foo/FooPage.tsx', source), []);
  });

  test('a layer imports only from itself and the layers below it', () => {
    assert.deepStrictEqual(
      check('src/lib/chess/x.ts', "import { a } from '@/modules/editor/y';"),
      ['layer-import']
    );
    assert.deepStrictEqual(
      check('src/ui/x.ts', "const page = import('@/views/home/HomePage');"),
      ['layer-import']
    );
    assert.deepStrictEqual(
      check('src/ui/x.ts', "import { a } from '@/modules/auth/y';"),
      ['layer-import']
    );
    assert.deepStrictEqual(
      check('src/lib/x.ts', "import { a } from '@/shared/utils/x';"),
      ['layer-import']
    );
    assert.deepStrictEqual(
      check(
        'src/modules/editor/x.ts',
        "import type { A } from '@/lib/types';\nimport { b } from '@/ui/Switch';\nimport '@/styles/main.scss';"
      ),
      []
    );
    assert.deepStrictEqual(
      check('src/app/x.ts', "import { a } from '@/views/home/y';"),
      []
    );
    assert.deepStrictEqual(
      check('src/index.tsx', "import { App } from '@/app/App';"),
      []
    );
  });

  test('a view never imports another view', () => {
    assert.deepStrictEqual(
      check('src/views/fairy/x.ts', "import { a } from '@/views/home/y';"),
      ['view-isolation']
    );
    assert.deepStrictEqual(
      check('src/views/fairy/x.ts', "import { a } from '@/views/fairy/y';"),
      []
    );
  });

  test('feature modules never depend on each other in a circle', () => {
    const file = (name: string, target: string) => ({
      path: `src/modules/${name}/${name}.ts`,
      source: `import { x } from '@/modules/${target}/x';`
    });
    const cycles = (...files: ReturnType<typeof file>[]) =>
      findStructureViolations(files).map(({ path, rule }) => [path, rule]);
    assert.deepStrictEqual(
      cycles(file('a', 'b'), file('b', 'c'), file('d', 'a'), file('a', 'a')),
      []
    );
    assert.deepStrictEqual(
      cycles(file('a', 'b'), file('b', 'c'), file('c', 'a'), file('d', 'a')),
      [
        ['src/modules/a/a.ts', 'module-cycle'],
        ['src/modules/b/b.ts', 'module-cycle'],
        ['src/modules/c/c.ts', 'module-cycle']
      ]
    );
    assert.deepStrictEqual(
      cycles(file('a', 'b'), {
        path: 'src/modules/b/lazy.ts',
        source: "void import('@/modules/a/x');"
      }).map(([path]) => path),
      ['src/modules/a/a.ts', 'src/modules/b/lazy.ts']
    );
  });

  test('source folders outside the layers are reported', () => {
    assert.deepStrictEqual(check('src/shared/x.ts'), ['layer-folder']);
  });

  test('declaration files are not checked as code', () => {
    assert.deepStrictEqual(
      check('src/lib/styles/x.module.scss.d.ts', 'export default styles;'),
      []
    );
  });

  test('code file names are camelCase or PascalCase without dots or dashes', () => {
    assert.deepStrictEqual(check('src/lib/foo-bar.ts'), ['file-name']);
    assert.deepStrictEqual(check('src/lib/Foo.types.ts'), [
      'file-name',
      'file-name'
    ]);
    assert.deepStrictEqual(check('src/lib/fooBar.ts'), []);
    assert.deepStrictEqual(check('src/lib/FooBar.tsx'), []);
  });

  test('a PascalCase .ts file must declare a class', () => {
    assert.deepStrictEqual(check('src/lib/Client.ts', 'const a = 1;'), [
      'file-name'
    ]);
    assert.deepStrictEqual(check('src/lib/Client.ts', 'class Client {}'), []);
    assert.deepStrictEqual(
      check('src/lib/Client.ts', 'export class Client {}'),
      []
    );
  });

  test('css modules live in styles folders with their declaration', () => {
    assert.deepStrictEqual(check('src/lib/x.module.scss'), [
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
    assert.deepStrictEqual(check('src/lib/styles/_fooBar.scss'), ['file-name']);
    assert.deepStrictEqual(check('src/lib/styles/_foo-bar.scss'), []);
  });

  test('test files are camelCase, grouped by area and kept short', () => {
    assert.deepStrictEqual(check('tests/ui/ui-state.test.ts'), ['file-name']);
    assert.deepStrictEqual(check('tests/ui-kit/uiState.test.ts'), [
      'file-name'
    ]);
    assert.deepStrictEqual(check('tests/support/ui-env.ts'), ['file-name']);
    assert.deepStrictEqual(check('tests/uiState.test.ts'), ['test-folder']);
    assert.deepStrictEqual(check('tests/ui/uiState.test.ts'), []);
    assert.deepStrictEqual(check('tests/support/popeyeRunner.mjs'), []);
    const long = 'x\n'.repeat(MAX_TEST_LINES);
    assert.deepStrictEqual(check('tests/ui/uiState.test.ts', long), [
      'test-length'
    ]);
    assert.deepStrictEqual(
      check('tests/ui/uiState.test.ts', long.slice(2)),
      []
    );
  });

  test('violations are reported in path order with their message', () => {
    assert.deepStrictEqual(
      findStructureViolations([
        { path: 'src/lib/useB.ts', source: 'export function useB() {}' },
        { path: 'src/lib/a-b.ts', source: '' }
      ]),
      [
        {
          path: 'src/lib/a-b.ts',
          rule: 'file-name',
          message: 'code files use camelCase or PascalCase names'
        },
        {
          path: 'src/lib/useB.ts',
          rule: 'hook-folder',
          message: 'hooks live in a hooks/ folder'
        }
      ]
    );
  });
});

describe('module templates', () => {
  test('a component gets its code, styles and exact declaration', () => {
    assert.deepStrictEqual(planModule('component', 'src/modules/foo/FooBar'), [
      {
        path: 'src/modules/foo/FooBar.tsx',
        content:
          "import styles from './styles/foo-bar.module.scss';\n\nexport interface FooBarProps {\n  title: string;\n}\n\nexport function FooBar({ title }: FooBarProps) {\n  return <section className={styles.root}>{title}</section>;\n}\n"
      },
      {
        path: 'src/modules/foo/styles/foo-bar.module.scss',
        content: SCSS
      },
      {
        path: 'src/modules/foo/styles/foo-bar.module.scss.d.ts',
        content: DTS
      }
    ]);
  });

  test('a page has the only allowed default export', () => {
    assert.deepStrictEqual(planModule('page', 'src/views/foo/FooPage')[0], {
      path: 'src/views/foo/FooPage.tsx',
      content:
        "import styles from './styles/foo-page.module.scss';\n\nexport default function FooPage() {\n  return <main className={styles.root} />;\n}\n"
    });
  });

  test('a hook, a util and a test render their templates', () => {
    assert.deepStrictEqual(planModule('hook', 'src/lib/hooks/useFoo'), [
      {
        path: 'src/lib/hooks/useFoo.ts',
        content:
          "import { useState } from 'react';\n\ninterface Options {\n  initialValue: string;\n}\n\nexport function useFoo({ initialValue }: Options) {\n  const [value, setValue] = useState(initialValue);\n  return { value, setValue };\n}\n"
      }
    ]);
    assert.deepStrictEqual(planModule('util', 'src/lib/utils/fooBar'), [
      {
        path: 'src/lib/utils/fooBar.ts',
        content:
          'export function fooBar(input: string): string {\n  return input.trim();\n}\n'
      }
    ]);
    assert.deepStrictEqual(planModule('test', 'ui/fooBar'), [
      {
        path: 'tests/ui/fooBar.test.ts',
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
      'src/views/foo/Foo',
      'a page name must be PascalCase and end in Page'
    ],
    ['page', 'src/a/FooPage', 'a page lives at src/views/<view>/<Name>Page'],
    [
      'test',
      '../foo',
      'a test target is a camelCase area and name, such as ui/fooBar'
    ],
    [
      'test',
      'fooBar',
      'a test target is a camelCase area and name, such as ui/fooBar'
    ],
    [
      'test',
      'ui/foo-bar',
      'a test target is a camelCase area and name, such as ui/fooBar'
    ]
  ];
  for (const [kind, target, message] of invalid)
    test(`${kind} ${target} is refused`, () => {
      assert.throws(() => planModule(kind, target), { message });
    });

  test('every generated module follows the structure rules', () => {
    const planned = [
      ...planModule('component', 'src/modules/foo/FooBar'),
      ...planModule('page', 'src/views/foo/FooPage'),
      ...planModule('hook', 'src/modules/foo/hooks/useFoo'),
      ...planModule('util', 'src/modules/foo/fooBar'),
      ...planModule('test', 'ui/fooBar')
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
