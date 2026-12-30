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
import { findStructureViolations } from '@scripts/structure-rules.ts';

const DTS =
  'declare const styles: {\n  readonly root: string;\n};\n\nexport default styles;\n';
const SCSS =
  "@use '@/styles/abstracts' as *;\n\n.root {\n  display: grid;\n  gap: space(2);\n}\n";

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
