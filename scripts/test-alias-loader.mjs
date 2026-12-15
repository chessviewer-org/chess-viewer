import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { transformSync } from 'esbuild';

import { pathAliases } from './path-aliases.mjs';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const EXTENSIONS = ['.ts', '.tsx', '.mts', '.js', '.jsx', '.mjs', '.json'];
const RAW_QUERY = '?raw';
const PREACT_COMPAT = {
  react: 'preact/compat',
  'react-dom': 'preact/compat',
  'react/jsx-runtime': 'preact/jsx-runtime',
  'react/jsx-dev-runtime': 'preact/jsx-runtime'
};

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

export function resolve(specifier, context, nextResolve) {
  if (Object.hasOwn(PREACT_COMPAT, specifier))
    return nextResolve(PREACT_COMPAT[specifier], context);
  const raw = specifier.endsWith(RAW_QUERY);
  const bare = raw ? specifier.slice(0, -RAW_QUERY.length) : specifier;
  const target = resolvePath(bare, context.parentURL);
  const file = target === null ? null : resolveFile(target);
  if (file === null) return nextResolve(specifier, context);
  return {
    url: `${pathToFileURL(file).href}${raw ? RAW_QUERY : ''}`,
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
  const { code } = transformSync(readFileSync(filePath, 'utf8'), {
    loader: url.endsWith('.tsx') ? 'tsx' : 'ts',
    format: 'esm',
    target: 'es2022',
    jsx: 'automatic',
    jsxImportSource: 'react',
    sourcefile: filePath,
    sourcemap: 'inline',
    define: { 'import.meta.env': 'globalThis.__VITE_TEST_ENV__' }
  });
  return { format: 'module', source: code, shortCircuit: true };
}
