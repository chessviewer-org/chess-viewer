import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { pathAliases } from './path-aliases.mjs';
import { transpile, transpileCached } from './test-transform.mjs';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const TRANSFORM_CACHE = path.join(
  projectRoot,
  'node_modules/.cache/test-transform'
);
const EXTENSIONS = ['.ts', '.tsx', '.mts', '.js', '.jsx', '.mjs', '.json'];
const RAW_QUERY = '?raw';
const INLINE_QUERY = '?inline';
const MIME_TYPES = { '.svg': 'image/svg+xml', '.png': 'image/png' };
const PREACT_COMPAT = {
  react: 'preact/compat',
  'react-dom': 'preact/compat',
  'react/jsx-runtime': 'preact/jsx-runtime',
  'react/jsx-dev-runtime': 'preact/jsx-runtime'
};

const mutation = process.env.CV_MUTATION
  ? JSON.parse(process.env.CV_MUTATION)
  : null;

const isFile = (file) => existsSync(file) && statSync(file).isFile();

function resolveFile(absPath) {
  if (isFile(absPath)) return absPath;
  const candidates = [
    ...EXTENSIONS.map((ext) => `${absPath}${ext}`),
    ...EXTENSIONS.map((ext) => path.join(absPath, `index${ext}`))
  ];
  return candidates.find(isFile) ?? null;
}

function mapAlias(specifier) {
  for (const [name, dir] of Object.entries(pathAliases)) {
    if (specifier === name) return dir;
    if (specifier.startsWith(`${name}/`))
      return path.join(dir, specifier.slice(name.length + 1));
  }
  return null;
}

function resolvePath(specifier, parentURL) {
  if (specifier.startsWith('/')) return path.join(projectRoot, specifier);
  if (specifier.startsWith('./') || specifier.startsWith('../')) {
    if (!parentURL?.startsWith('file:')) return null;
    return fileURLToPath(new URL(specifier, parentURL));
  }
  return mapAlias(specifier);
}

export function resolveModule(specifier, importer) {
  const target = resolvePath(specifier, pathToFileURL(importer).href);
  return target === null ? null : resolveFile(target);
}

export function resolve(specifier, context, nextResolve) {
  if (Object.hasOwn(PREACT_COMPAT, specifier))
    return nextResolve(PREACT_COMPAT[specifier], context);
  const query = [RAW_QUERY, INLINE_QUERY].find((suffix) =>
    specifier.endsWith(suffix)
  );
  const bare = query ? specifier.slice(0, -query.length) : specifier;
  const target = resolvePath(bare, context.parentURL);
  const file = target === null ? null : resolveFile(target);
  if (file === null) return nextResolve(specifier, context);
  return {
    url: `${pathToFileURL(file).href}${query ?? ''}`,
    shortCircuit: true
  };
}

export function load(url, context, nextLoad) {
  if (url.endsWith('.scss'))
    return {
      format: 'module',
      source: 'export default new Proxy({}, { get: (_, key) => String(key) });',
      shortCircuit: true
    };
  if (url.endsWith(INLINE_QUERY)) {
    const file = fileURLToPath(url.slice(0, -INLINE_QUERY.length));
    const mime = MIME_TYPES[path.extname(file)];
    if (!mime) throw new Error(`No inline MIME type for ${file}`);
    const data = readFileSync(file).toString('base64');
    return {
      format: 'module',
      source: `export default ${JSON.stringify(`data:${mime};base64,${data}`)};`,
      shortCircuit: true
    };
  }
  if (url.endsWith(RAW_QUERY)) {
    const text = readFileSync(
      fileURLToPath(url.slice(0, -RAW_QUERY.length)),
      'utf8'
    );
    return {
      format: 'module',
      source: `export default ${JSON.stringify(text)};`,
      shortCircuit: true
    };
  }
  const isProjectTs =
    url.startsWith('file:') &&
    /\.(ts|tsx|mts)$/.test(url) &&
    !url.includes('/node_modules/');
  if (!isProjectTs) return nextLoad(url, context);

  const filePath = fileURLToPath(url);
  return {
    format: 'module',
    source:
      mutation?.file === filePath
        ? transpile(filePath, mutation.source)
        : transpileCached(
            filePath,
            readFileSync(filePath, 'utf8'),
            TRANSFORM_CACHE
          ),
    shortCircuit: true
  };
}
