import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const VIEW_PAGE = /^src\/views\/[a-z][A-Za-z0-9]*\/[A-Z][A-Za-z0-9]*Page$/;
const TEMPLATES = fileURLToPath(new URL('templates/', import.meta.url));
const SAFE_TARGET = /^src(\/[A-Za-z0-9-]+)+$/;
const PASCAL_NAME = /^[A-Z][A-Za-z0-9]*$/;
const CAMEL_NAME = /^[a-z][A-Za-z0-9]*$/;
const TEST_TARGET = /^[a-z][A-Za-z0-9]*\/[a-z][A-Za-z0-9]*$/;
const HOOK_NAME = /^use[A-Z][A-Za-z0-9]*$/;
const USAGE =
  'Usage: pnpm new <component|hook|util|page|test> <src/layer/path/Name | area/testName>';

export interface PlannedFile {
  path: string;
  content: string;
}

export type ModuleKind = 'component' | 'hook' | 'util' | 'page' | 'test';

const kebabCase = (name: string) =>
  name
    .replaceAll(/(?<=[a-z0-9])[A-Z]/g, (letter) => `-${letter}`)
    .toLowerCase();

function render(template: string, name: string) {
  return readFileSync(path.join(TEMPLATES, `${template}.tpl`), 'utf8')
    .replaceAll('__NAME__', name)
    .replaceAll('__KEBAB__', kebabCase(name));
}

function ensure(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function styled(template: string, target: string, name: string): PlannedFile[] {
  const module = `${path.dirname(target)}/styles/${kebabCase(name)}.module.scss`;
  return [
    { path: `${target}.tsx`, content: render(template, name) },
    { path: module, content: render('styles.module.scss', name) },
    { path: `${module}.d.ts`, content: render('styles.module.scss.d.ts', name) }
  ];
}

export function planModule(kind: ModuleKind, target: string): PlannedFile[] {
  if (kind === 'test') {
    ensure(
      TEST_TARGET.test(target),
      'a test target is a camelCase area and name, such as ui/fooBar'
    );
    return [
      {
        path: `tests/${target}.test.ts`,
        content: render('test.ts', path.basename(target))
      }
    ];
  }
  ensure(SAFE_TARGET.test(target), 'the target must be a path inside src/');
  const name = path.basename(target);
  const folder = path.basename(path.dirname(target));

  if (kind === 'component') {
    ensure(PASCAL_NAME.test(name), 'a component name must be PascalCase');
    return styled('component.tsx', target, name);
  }
  if (kind === 'page') {
    ensure(
      PASCAL_NAME.test(name) && name.endsWith('Page'),
      'a page name must be PascalCase and end in Page'
    );
    ensure(
      VIEW_PAGE.test(target),
      'a page lives at src/views/<view>/<Name>Page'
    );
    return styled('page.tsx', target, name);
  }
  if (kind === 'hook') {
    ensure(HOOK_NAME.test(name), 'a hook name must start with use');
    ensure(folder === 'hooks', 'a hook must be inside a hooks/ folder');
    return [{ path: `${target}.ts`, content: render('hook.ts', name) }];
  }
  ensure(CAMEL_NAME.test(name), 'a util name must be camelCase');
  return [{ path: `${target}.ts`, content: render('util.ts', name) }];
}

export function writePlannedFiles(files: readonly PlannedFile[], root: string) {
  for (const file of files) {
    const destination = path.join(root, file.path);
    mkdirSync(path.dirname(destination), { recursive: true });
    writeFileSync(destination, file.content, { flag: 'wx' });
  }
}

const KINDS = new Set<string>(['component', 'hook', 'util', 'page', 'test']);

if (process.argv[1] === import.meta.filename) {
  const [kind, target] = process.argv.slice(2);
  try {
    ensure(
      kind !== undefined && KINDS.has(kind) && target !== undefined,
      USAGE
    );
    const files = planModule(kind as ModuleKind, target as string);
    writePlannedFiles(files, process.cwd());
    for (const file of files) process.stdout.write(`created ${file.path}\n`);
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n`);
    process.exit(1);
  }
}
