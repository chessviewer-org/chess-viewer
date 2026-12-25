import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';

const HTTPS_ONLY = 'Strict-Transport-Security';
const MIME: Readonly<Record<string, string>> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml'
};

interface HeaderRule {
  pattern: RegExp;
  changes: (readonly [name: string, value: string | null])[];
}

function readHeaderRules(text: string): HeaderRule[] {
  const rules: HeaderRule[] = [];
  for (const line of text.split('\n')) {
    const entry = line.trim();
    if (!entry || entry.startsWith('#')) continue;
    if (line.startsWith('/')) {
      const source = entry.replaceAll('.', '\\.').replaceAll('*', '.*');
      rules.push({ pattern: new RegExp(`^${source}$`), changes: [] });
    } else if (entry.startsWith('! ')) {
      rules.at(-1)?.changes.push([entry.slice(2), null]);
    } else {
      const colon = entry.indexOf(':');
      rules
        .at(-1)
        ?.changes.push([entry.slice(0, colon), entry.slice(colon + 1).trim()]);
    }
  }
  return rules;
}

function headersFor(rules: readonly HeaderRule[], pathname: string) {
  const headers = new Map<string, string>();
  for (const { pattern, changes } of rules) {
    if (!pattern.test(pathname)) continue;
    for (const [name, value] of changes) {
      const current = headers.get(name);
      if (value === null) headers.delete(name);
      else headers.set(name, current ? `${current}, ${value}` : value);
    }
  }
  headers.delete(HTTPS_ONLY);
  return headers;
}

const site = path.resolve(process.env['E2E_SITE'] ?? 'dist');
const rules = readHeaderRules(
  readFileSync(path.join(site, '_headers'), 'utf8')
);

function findFile(pathname: string): string | null {
  const target = path.join(site, pathname);
  if (target !== site && !target.startsWith(site + path.sep)) return null;
  return (
    [target, `${target}.html`, path.join(target, 'index.html')].find(
      (file) => existsSync(file) && statSync(file).isFile()
    ) ?? null
  );
}

createServer((request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://localhost');
  const file = findFile(decodeURIComponent(pathname));
  const served = file ?? path.join(site, '404.html');
  const headers = headersFor(rules, pathname);
  headers.set(
    'Content-Type',
    MIME[path.extname(served)] ?? 'application/octet-stream'
  );
  response.writeHead(file ? 200 : 404, Object.fromEntries(headers));
  response.end(readFileSync(served));
}).listen(Number(process.argv[2]), 'localhost');
