import type { Cursor } from './cursor';

const ESCAPES: Readonly<Record<string, string>> = {
  '0': '\0',
  a: '\u0007',
  b: '\b',
  t: '\t',
  '\t': '\t',
  n: '\n',
  v: '\v',
  f: '\f',
  r: '\r',
  e: '\u001B',
  ' ': ' ',
  '"': '"',
  '/': '/',
  '\\': '\\',
  N: '\u0085',
  _: '\u00A0',
  L: '\u2028',
  P: '\u2029'
};
const HEX_ESCAPES: Readonly<Record<string, number>> = { x: 2, u: 4, U: 8 };
const MAX_CODE_POINT = 1_114_111;

function readEscape(cursor: Cursor): string {
  cursor.index++;
  const code = cursor.peek();
  if (code === '\n') {
    cursor.newline();
    cursor.skipBlanks();
    return '';
  }
  const known = ESCAPES[code];
  cursor.index++;
  if (known !== undefined) return known;
  const length = HEX_ESCAPES[code];
  if (!length) return cursor.fail();
  const digits = cursor.text.slice(cursor.index, cursor.index + length);
  const point = Number.parseInt(digits, 16);
  if (
    digits.length !== length ||
    !/^[\da-f]+$/i.test(digits) ||
    point > MAX_CODE_POINT
  )
    return cursor.fail();
  cursor.index += length;
  return String.fromCodePoint(point);
}

export function readQuoted(cursor: Cursor): string {
  const quote = cursor.peek();
  const special = quote === '"' ? /["\\\n]/g : /['\n]/g;
  const parts: string[] = [];
  cursor.index++;
  for (;;) {
    special.lastIndex = cursor.index;
    const end = special.exec(cursor.text)?.index;
    if (end === undefined) return cursor.fail();
    const text = cursor.text.slice(cursor.index, end);
    cursor.index = end;
    if (cursor.peek() === '\n') {
      parts.push(text.replace(/[ \t]+$/, ''), cursor.foldBreaks());
    } else if (cursor.peek() === '\\') {
      parts.push(text, readEscape(cursor));
    } else {
      parts.push(text);
      cursor.index++;
      if (quote === '"' || cursor.peek() !== "'") return parts.join('');
      parts.push("'");
      cursor.index++;
    }
  }
}

function readHeader(cursor: Cursor): { chomp: string; indent: number } {
  cursor.index++;
  let chomp = '';
  let indent = 0;
  for (; !cursor.isBreakAt(cursor.index); cursor.index++) {
    if (!chomp && /[+-]/.test(cursor.peek())) chomp = cursor.peek();
    else if (!indent && /[1-9]/.test(cursor.peek()))
      indent = Number(cursor.peek());
    else cursor.fail();
  }
  cursor.endLine();
  if (!cursor.atEnd) cursor.newline();
  return { chomp, indent };
}

function readLines(cursor: Cursor, least: number, explicit: number): string[] {
  let indent = explicit ? least + explicit - 1 : 0;
  const lines: string[] = [];
  while (!cursor.atEnd) {
    const start = cursor.index;
    cursor.skipIndent();
    const { column } = cursor;
    if (cursor.atLineEnd) {
      lines.push(indent ? ' '.repeat(Math.max(0, column - indent)) : '');
    } else {
      indent ||= Math.max(column, least);
      if (column < indent) {
        cursor.index = start;
        break;
      }
      cursor.index = start + indent;
      lines.push(cursor.toLineEnd());
    }
    if (cursor.atEnd) break;
    cursor.newline();
  }
  return lines;
}

function fold(lines: readonly string[]): string {
  let text = lines[0] ?? '';
  let blanks = 0;
  let spaced = /^[ \t]/.test(text);
  let started = text !== '';
  for (const line of lines.slice(1)) {
    if (line === '') {
      blanks++;
      continue;
    }
    const indented = /^[ \t]/.test(line);
    if (!started) text += '\n'.repeat(blanks + 1);
    else if (indented || spaced) text += '\n'.repeat(blanks + 1);
    else text += blanks ? '\n'.repeat(blanks) : ' ';
    text += line;
    blanks = 0;
    spaced = indented;
    started = true;
  }
  return text;
}

export function readBlockScalar(cursor: Cursor, parentIndent: number): string {
  const folded = cursor.peek() === '>';
  const { chomp, indent } = readHeader(cursor);
  const lines = readLines(cursor, Math.max(parentIndent + 1, 1), indent);
  let end = lines.length;
  while (end > 0 && lines[end - 1] === '') end--;
  const body = lines.slice(0, end);
  const text = folded ? fold(body) : body.join('\n');
  if (chomp === '+')
    return text + '\n'.repeat(lines.length - end + (end ? 1 : 0));
  return chomp === '-' || end === 0 ? text : `${text}\n`;
}
