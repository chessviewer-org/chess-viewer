import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const source = execFileSync(
  'tar',
  [
    '-xzOf',
    'public/licenses/popeye/popeye-4.103-source.tar.gz',
    '--wildcards',
    '*/output/plaintext/language_dependant.c'
  ],
  { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }
);

const LANGUAGE_INDEX = { fr: 0, de: 1, en: 2 } as const;

export function english(name: string): string[] {
  return table(name, 'en');
}

export function table(
  name: string,
  language: keyof typeof LANGUAGE_INDEX
): string[] {
  const start = source.search(new RegExp(`[ *]${name}\\[LanguageCount\\]`));
  assert.ok(start >= 0, name);
  const open = source.indexOf('{', start);
  let depth = 0;
  let end = open;
  for (; end < source.length; end++) {
    if (source[end] === '{') depth++;
    if (source[end] === '}' && --depth === 0) break;
  }
  const body = source.slice(open + 1, end).replaceAll(/\/\*[\s\S]*?\*\//g, '');
  const blocks: string[] = [];
  let level = 0;
  let from = 0;
  for (let index = 0; index < body.length; index++) {
    if (body[index] === '{' && level++ === 0) from = index;
    if (body[index] === '}' && --level === 0)
      blocks.push(body.slice(from, index));
  }
  return [
    ...blocks[LANGUAGE_INDEX[language]]!.matchAll(/"((?:[^"\\]|\\.)*)"/g)
  ].map((match) => match[1]!.replaceAll('\\n', '\n'));
}

export function pieceSlots(
  language: 'French' | 'German' | 'English'
): string[] {
  const start = source.indexOf(`/* ${language} PieNamString */`);
  const next = source.indexOf('PieNamString */', start + 20);
  const end = next < 0 ? source.indexOf('}\n};', start) : next;
  return [...source.slice(start, end).matchAll(/\{'(.)','(.)'\}/g)].map(
    (match) => `${match[1]}${match[2]}`.trim().toUpperCase()
  );
}

export const isWalkCode = (code: string) => code !== '' && code !== '.';

export function pieceCodes(): string[] {
  return pieceSlots('English').filter(isWalkCode);
}
