import type { YamlMap, YamlValue } from './yamlValue';

const PLAIN = /^\p{L}[\p{L}\p{N} ,.()/-]*$/u;
const PLAIN_WORDS = /^(?:y|n|yes|no|on|off|true|false|null)$/i;
const ESCAPED =
  /[^\n\u0020-\u007E\u00A0-\u2027\u202A-\uD7FF\uE000-\uFEFE\uFF00-\uFFFD\u{10000}-\u{10FFFF}]/u;

const escapeUnicode = (text: string) =>
  JSON.stringify(text).replaceAll(
    /[\u007F-\u009F\u2028\u2029\uFEFF\uFFFE\uFFFF]/g,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`
  );

function blockScalar(text: string, indent: string): string {
  const trailing = text.length - text.replace(/\n+$/, '').length;
  const chomp = trailing === 0 ? '-' : trailing === 1 ? '' : '+';
  const lines = text.slice(0, trailing ? -1 : undefined).split('\n');
  const width = /^[\n ]/.test(text) ? '2' : '';
  return [
    `|${width}${chomp}`,
    ...lines.map((line) => (line ? `${indent}${line}` : ''))
  ].join('\n');
}

function scalar(value: string | number | null, indent: string): string {
  if (value === null) return 'null';
  if (typeof value === 'number') return String(value);
  if (ESCAPED.test(value) || /^\n+$/.test(value)) return escapeUnicode(value);
  if (value.includes('\n')) return blockScalar(value, indent);
  if (PLAIN.test(value) && !PLAIN_WORDS.test(value) && !value.endsWith(' '))
    return value;
  return `'${value.replaceAll("'", "''")}'`;
}

const keyText = (key: string) =>
  key.includes('\n') ? escapeUnicode(key) : scalar(key, '');

function nested(value: YamlValue, indent: string): string {
  if (Array.isArray(value)) {
    if (value.length === 0) return ' []';
    return `\n${sequence(value, indent)}`;
  }
  if (value instanceof Map)
    return value.size === 0 ? ' {}' : `\n${mapping(value, indent)}`;
  return ` ${scalar(value, indent)}`;
}

const sequence = (items: readonly YamlValue[], indent: string): string =>
  items.map((item) => `${indent}-${nested(item, `${indent}  `)}`).join('\n');

const mapping = (map: YamlMap, indent: string): string =>
  [...map]
    .map(
      ([key, value]) =>
        `${indent}${keyText(key)}:${nested(value, `${indent}  `)}`
    )
    .join('\n');

export function writeYamlDocument(map: YamlMap): string {
  return `---\n${mapping(map, '')}\n`;
}
