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
const RE_EXPORT = /^export (?:\*|\{[^}]*\})[^;'"]*from ['"](?:@\/|\.)/m;
const DEFAULT_EXPORT = /^export default\b/m;
const COMMENT = /^\s*(?:\/\/|\/\*|\{\s*\/\*)/;
const PUBLIC_NOTICE = 'src/lib/platform/visitReport.ts';
const ACRONYM = /[A-Z]{3}/;
const DIRECT_STORAGE = /\b(?:local|session)Storage\.(?:get|set|remove)Item\b/;
const RAW_STORAGE = new Set([
  'src/lib/platform/browserStorage.ts',
  'src/modules/auth/core/SessionManager.ts',
  'src/modules/history/store/historyDbCore.ts',
  'src/modules/history/store/historyLegacy.ts',
  'src/modules/history/store/historyPartition.ts',
  'src/modules/history/sync/cloudSyncStorage.ts',
  'src/modules/latex/project/projectStorage.ts',
  'src/views/settings/components/DataManagement.tsx',
  'src/views/settings/components/data/storageData.ts'
]);
const COMPONENT_STYLE: ReadonlyArray<[pattern: RegExp, message: string]> = [
  [
    /^(?:export )?const [A-Z][a-z]\w*(?:: [^=\n]+)? = (?:memo\(\s*)?(?:<[^>]*>)?\(/m,
    'write a component as `function Name()` or `memo(function Name() {})`'
  ],
  [/^export \{(?![^}]*\} from)/m, 'put `export` in front of the declaration'],
  [/\bReact\.[A-Z]/, "import the name from 'react' instead of `React.Name`"],
  [
    /function [A-Z]\w*\(\{[^}]*\}: \{/,
    'describe the props in an `interface NameProps`'
  ],
  [
    /className=\{`[^`]*\? '' :|className=\{`[^`]*: ''\}/,
    'join optional class names with classNames()'
  ]
];
const ROUTE_PAGE =
  /^src\/views\/[a-z][A-Za-z0-9]*\/[A-Z][A-Za-z0-9]*Page\.tsx$/;
const ALIAS_IMPORT =
  /(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)['"]@\/([^/'"]+)(?:\/([^/'"]+))?/g;

export const LAYERS: Readonly<Record<string, number>> = {
  styles: 0,
  assets: 0,
  config: 1,
  lib: 1,
  ui: 2,
  modules: 3,
  views: 4,
  app: 5
};

function layerOf(path: string): { layer: string; slice: string } {
  const [, top = '', slice = ''] = path.split('/');
  return path.split('/').length === 2
    ? { layer: 'app', slice: '' }
    : { layer: top, slice };
}

function checkLayers({ path, source }: SourceFile): Violation[] {
  const found: Violation[] = [];
  const { layer, slice } = layerOf(path);
  const rank = LAYERS[layer];
  if (rank === undefined) {
    found.push({
      path,
      rule: 'layer-folder',
      message: `src/${layer}/ is not a layer; use ${Object.keys(LAYERS).join(', ')}`
    });
    return found;
  }
  for (const [, target = '', targetSlice = ''] of source.matchAll(
    ALIAS_IMPORT
  )) {
    const targetRank = LAYERS[target];
    if (targetRank === undefined || targetRank > rank)
      found.push({
        path,
        rule: 'layer-import',
        message: `${layer} cannot import from @/${target}; a layer imports only from itself or the layers below it`
      });
    else if (layer === 'views' && target === 'views' && targetSlice !== slice)
      found.push({
        path,
        rule: 'view-isolation',
        message: `views/${slice} cannot import views/${targetSlice}; move shared code into modules/`
      });
  }
  return found;
}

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
  if (
    path !== PUBLIC_NOTICE &&
    source.split('\n').some((line) => COMMENT.test(line))
  )
    add('comment', 'say it in a name; code has no comments');
  if (ACRONYM.test(name))
    add('file-name', 'write acronyms as words: FenField, not FENField');
  if (file === 'index.tsx' && folder !== 'src' && folder !== 'icons')
    add('file-name', 'name the file after its component');
  if (DIRECT_STORAGE.test(source) && !RAW_STORAGE.has(path))
    add('browser-storage', 'use localStore or tabStore');
  if (file.endsWith('.tsx'))
    for (const [pattern, message] of COMPONENT_STYLE)
      if (pattern.test(source)) add('component-style', message);
  if (HOOK_NAME.test(name)) {
    if (folder !== 'hooks') add('hook-folder', 'hooks live in a hooks/ folder');
    if (!HOOK_EXPORT.test(source))
      add('hook-export', 'a hook file must export a use* function');
  }
  if (DEFAULT_EXPORT.test(source) && !ROUTE_PAGE.test(path))
    add(
      'named-export',
      'only route pages (src/views/<view>/*Page.tsx) use a default export'
    );
  if (RE_EXPORT.test(source))
    add(
      're-export',
      'import from the file that defines the value; a pass-through file pulls unrelated code into the page'
    );
  return [...found, ...checkLayers({ path, source })];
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

export const MAX_TEST_LINES = 400;

function checkTest({ path, source }: SourceFile): Violation[] {
  const segments = path.split('/');
  const name = segments.at(-1)?.split('.')[0] ?? '';
  const found: Violation[] = [];
  const add = (rule: string, message: string) =>
    found.push({ path, rule, message });

  if (![name, ...segments.slice(1, -1)].every((part) => CAMEL_NAME.test(part)))
    add('file-name', 'test files and folders use camelCase names');
  if (segments.length < 3)
    add('test-folder', 'tests live in an area folder such as tests/ui/');
  if (source.split('\n').length > MAX_TEST_LINES)
    add('test-length', `a test file stays within ${MAX_TEST_LINES} lines`);
  return found;
}

function moduleOf(path: string): string | undefined {
  return /^src\/modules\/([^/]+)\//.exec(path)?.[1];
}

function checkModuleCycles(files: readonly SourceFile[]): Violation[] {
  const imports = new Map<string, Map<string, string>>();
  for (const { path, source } of files) {
    const from = moduleOf(path);
    if (from === undefined || !CODE_FILE.test(path)) continue;
    const targets = imports.get(from) ?? new Map<string, string>();
    imports.set(from, targets);
    for (const [, layer, target = ''] of source.matchAll(ALIAS_IMPORT))
      if (layer === 'modules' && target !== from && !targets.has(target))
        targets.set(target, path);
  }
  const reaches = (from: string, goal: string, seen = new Set<string>()) => {
    if (seen.has(from)) return false;
    seen.add(from);
    for (const next of imports.get(from)?.keys() ?? [])
      if (next === goal || reaches(next, goal, seen)) return true;
    return false;
  };
  return [...imports].flatMap(([from, targets]) =>
    [...targets]
      .filter(([target]) => reaches(target, from))
      .map(([target, path]) => ({
        path,
        rule: 'module-cycle',
        message: `modules/${from} imports modules/${target}, which leads back to modules/${from}; move the shared code down or the caller up`
      }))
  );
}

export function findStructureViolations(files: readonly SourceFile[]) {
  const paths = new Set(files.map((file) => file.path));
  return files
    .flatMap((file) => {
      if (file.path.startsWith('tests/')) return checkTest(file);
      if (file.path.endsWith('.scss')) return checkStyle(file.path, paths);
      if (file.path.endsWith('.d.ts') || !CODE_FILE.test(file.path)) return [];
      return checkCode(file);
    })
    .concat(checkModuleCycles(files))
    .sort((a, b) => a.path.localeCompare(b.path));
}
