export interface SourceFile {
  path: string;
  source: string;
}

export interface Violation {
  path: string;
  rule: string;
  message: string;
}

const CODE_FILE = /\.tsx?$/;
const CODE_NAME = /^[A-Za-z][A-Za-z0-9]*$/;
const CAMEL_NAME = /^[a-z][A-Za-z0-9]*$/;
const SCSS_NAME = /^_?[a-z0-9]+(-[a-z0-9]+)*(\.module)?\.scss$/;
const HOOK_NAME = /^use[A-Z]/;
const HOOK_EXPORT = /^export (async )?(function|const) use[A-Z]/m;
const DEFAULT_EXPORT = /^export default\b/m;
const ROUTE_PAGE = /Page\.tsx$/;

function parts(path: string) {
  const segments = path.split('/');
  const file = segments.at(-1) ?? '';
  return { file, folder: segments.at(-2) ?? '' };
}

function checkCode({ path, source }: SourceFile): Violation[] {
  const { file, folder } = parts(path);
  const name = file.replace(CODE_FILE, '');
  const found: Violation[] = [];
  const add = (rule: string, message: string) =>
    found.push({ path, rule, message });

  if (!CODE_NAME.test(name))
    add('file-name', 'code files use camelCase or PascalCase names');
  if (
    file.endsWith('.ts') &&
    /^[A-Z]/.test(name) &&
    !/^(export )?class /m.test(source)
  )
    add('file-name', 'a PascalCase .ts file must declare a class');
  if (HOOK_NAME.test(name)) {
    if (folder !== 'hooks') add('hook-folder', 'hooks live in a hooks/ folder');
    if (!HOOK_EXPORT.test(source))
      add('hook-export', 'a hook file must export a use* function');
  }
  if (DEFAULT_EXPORT.test(source) && !ROUTE_PAGE.test(file))
    add('named-export', 'only route pages (*Page.tsx) use a default export');
  return found;
}

function checkStyle(path: string, paths: ReadonlySet<string>): Violation[] {
  const { file, folder } = parts(path);
  const found: Violation[] = [];
  const add = (rule: string, message: string) =>
    found.push({ path, rule, message });

  if (!SCSS_NAME.test(file))
    add('file-name', 'SCSS files use kebab-case names');
  if (file.endsWith('.module.scss')) {
    if (folder !== 'styles')
      add('style-folder', 'CSS modules live in a styles/ folder');
    if (!paths.has(`${path}.d.ts`))
      add('style-types', 'a CSS module needs a .module.scss.d.ts file');
  }
  return found;
}

function checkTest(path: string): Violation[] {
  const name = parts(path).file.split('.')[0] ?? '';
  return CAMEL_NAME.test(name)
    ? []
    : [{ path, rule: 'file-name', message: 'test files use camelCase names' }];
}

export function findStructureViolations(files: readonly SourceFile[]) {
  const paths = new Set(files.map((file) => file.path));
  return files
    .flatMap((file) => {
      if (file.path.startsWith('tests/')) return checkTest(file.path);
      if (file.path.endsWith('.scss')) return checkStyle(file.path, paths);
      if (file.path.endsWith('.d.ts') || !CODE_FILE.test(file.path)) return [];
      return checkCode(file);
    })
    .sort((a, b) => a.path.localeCompare(b.path));
}
