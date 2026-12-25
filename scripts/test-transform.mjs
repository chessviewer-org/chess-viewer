import { createHash } from 'node:crypto';
import {
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
process.env['ESBUILD_WORKER_THREADS'] = '0';
const { version } = require('esbuild/package.json');
const OPTIONS = {
  format: 'esm',
  target: 'es2022',
  jsx: 'automatic',
  jsxImportSource: 'react',
  sourcemap: 'inline',
  define: { 'import.meta.env': 'globalThis.__VITE_TEST_ENV__' }
};
const RECIPE = JSON.stringify([version, OPTIONS]);

const digest = (...parts) =>
  createHash('sha256').update(parts.join('\0')).digest('hex');

export function transpile(file, source) {
  return require('esbuild').transformSync(source, {
    ...OPTIONS,
    loader: file.endsWith('.tsx') ? 'tsx' : 'ts',
    sourcefile: file
  }).code;
}

function read(entry) {
  try {
    return readFileSync(entry, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return '';
    throw error;
  }
}

export function transpileCached(file, source, directory) {
  const entry = path.join(directory, `${digest(file)}.js`);
  const key = digest(RECIPE, file, source);
  const stored = read(entry);
  const code = stored.slice(key.length * 2);
  if (stored.startsWith(key + digest(key, code))) return code;

  const fresh = transpile(file, source);
  const unfinished = `${entry}.${process.pid}`;
  mkdirSync(directory, { recursive: true });
  try {
    writeFileSync(unfinished, key + digest(key, fresh) + fresh);
    renameSync(unfinished, entry);
  } finally {
    rmSync(unfinished, { force: true });
  }
  return fresh;
}
