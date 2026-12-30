import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  findStructureViolations,
  MAX_TEST_LINES
} from '@scripts/structure-rules.ts';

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

  test('a component is written one way', () => {
    for (const source of [
      'export const Foo = () => null;',
      'const Foo = ({ a }: FooProps) => a;',
      'export const Foo: FC<FooProps> = ({ a }) => a;',
      'export const Foo = memo(({ a }: FooProps) => a);',
      'export const Foo = memo(\n  ({ a }: FooProps) => a\n);',
      'function Foo() {}\nexport { Foo };',
      'function Foo({ a }: { a: React.ReactNode }) {}',
      'export function Foo({ a, b }: { a: string; b: string }) {}',
      "<a className={`${styles.a} ${on ? styles.b : ''}`} />",
      "<a className={`${styles.a} ${on ? '' : styles.b}`} />"
    ])
      assert.ok(
        check('src/ui/Foo.tsx', source).includes('component-style'),
        source
      );
    for (const source of [
      'export function Foo({ a }: FooProps) {}',
      'export const Foo = memo(function Foo({ a }: FooProps) {});',
      'const FooContext = createContext(null);',
      'const ROWS = (1 + 2) * 3;',
      '<a className={`${styles.a} ${styles.b}`} />',
      '<a className={classNames(styles.a, on && styles.b)} />'
    ])
      assert.deepStrictEqual(check('src/ui/Foo.tsx', source), [], source);
  });

  test('code speaks without comments, except the visitor count notice', () => {
    for (const source of [
      '// why',
      'const a = 1;\n  /** what */\nconst b = 2;',
      '<p>\n  {/* text */}\n</p>'
    ])
      assert.deepStrictEqual(check('src/lib/x.ts', source), ['comment']);
    assert.deepStrictEqual(
      check('src/lib/x.ts', "const a = 'https://a.b'; const c = 4 / 2;"),
      []
    );
    assert.deepStrictEqual(
      check('src/lib/platform/visitReport.ts', '// ANONYMOUS'),
      []
    );
  });

  test('files are named after what they hold, acronyms as words', () => {
    for (const path of ['src/ui/FENField.tsx', 'src/ui/Foo/index.tsx'])
      assert.deepStrictEqual(check(path, ''), ['file-name'], path);
    for (const path of [
      'src/ui/FenField.tsx',
      'src/index.tsx',
      'src/assets/icons/index.tsx'
    ])
      assert.deepStrictEqual(check(path, ''), [], path);
  });

  test('browser storage goes through the shared stores', () => {
    for (const source of [
      "localStorage.getItem('a');",
      "window.sessionStorage.setItem('a', 'b');",
      "localStorage.removeItem('a');"
    ])
      assert.deepStrictEqual(check('src/lib/x.ts', source), [
        'browser-storage'
      ]);
    assert.deepStrictEqual(check('src/lib/x.ts', "localStore.get('a');"), []);
    assert.deepStrictEqual(
      check(
        'src/modules/auth/core/SessionManager.ts',
        "class A {}\nlocalStorage.getItem('a');"
      ),
      []
    );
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
