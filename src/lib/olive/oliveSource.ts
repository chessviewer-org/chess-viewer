import type { YamlMap, YamlValue } from '@/lib/yaml/yamlValue';

const ORIGIN =
  /^(.*?)(?:, vol\. ([^,]+))?(?:, issue ([^,]+))?(?:, no\. ([^,]+))?(?:, ((?:(?:\d{1,2}\/)?\d{1,2}\/)?\d{4}(?:-\d{4})?))?$/;
const AWARD = /^(.*?)(?: \((.+)\))?$/;
const OLD_DATE = /^(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?$/;

export const singleLine = (text: string) => text.replaceAll(/\s+/g, ' ').trim();

export function textOf(value: YamlValue | undefined): string {
  return typeof value === 'string' || typeof value === 'number'
    ? singleLine(String(value))
    : '';
}

export const listOf = (value: YamlValue | undefined): string[] =>
  (Array.isArray(value) ? value : [value]).map(textOf).filter(Boolean);

const datePart = (part: string) =>
  /^\d+$/.test(part) ? part.replace(/^0+/, '') : part;

function dateText(value: YamlValue | undefined): string {
  const parts =
    value instanceof Map
      ? ['day', 'month', 'year'].map((part) => textOf(value.get(part)))
      : OLD_DATE.exec(textOf(value))?.slice(1).reverse();
  return parts
    ? parts
        .map((part) => datePart(part ?? ''))
        .filter(Boolean)
        .join('/')
    : textOf(value);
}

function oldSourceId(value: string): { issue: string; number: string } {
  const [first = '', second] = value.split('/').map((part) => part.trim());
  return second === undefined
    ? { issue: '', number: first }
    : { issue: first, number: second };
}

function originParts(entry: YamlMap) {
  const source = entry.get('source');
  if (source instanceof Map)
    return {
      name: textOf(source.get('name')),
      volume: textOf(source.get('volume')),
      issue: textOf(source.get('issue')),
      number: textOf(source.get('problemid')),
      date: dateText(source.get('date'))
    };
  return {
    name: textOf(source),
    volume: '',
    ...oldSourceId(textOf(entry.get('source-id'))),
    date: dateText(entry.get('date'))
  };
}

export function originText(entry: YamlMap): string {
  const { name, volume, issue, number, date } = originParts(entry);
  return [
    name,
    volume && `vol. ${volume}`,
    issue && `issue ${issue}`,
    number && `no. ${number}`,
    date
  ]
    .filter(Boolean)
    .join(', ');
}

function dateValue(text: string): YamlMap {
  const parts = text.split('/');
  const year = parts.at(-1)!;
  const date: YamlMap = new Map([
    ['year', year.includes('-') ? year : Number(year)]
  ]);
  if (parts.length > 1) date.set('month', Number(parts.at(-2)));
  if (parts.length > 2) date.set('day', Number(parts[0]));
  return date;
}

export function sourceValue(origin: string): YamlMap {
  const [, name = '', volume, issue, number, date] = ORIGIN.exec(origin) ?? [];
  const source: YamlMap = new Map([['name', name]]);
  if (volume) source.set('volume', volume);
  if (issue) source.set('issue', issue);
  if (number) source.set('problemid', number);
  if (date) source.set('date', dateValue(date));
  return source;
}

export function awardText(entry: YamlMap): string {
  const award = entry.get('award');
  if (!(award instanceof Map)) return textOf(entry.get('distinction'));
  const tourney = award.get('tourney');
  const name = tourney instanceof Map ? textOf(tourney.get('name')) : '';
  const distinction = textOf(award.get('distinction'));
  return name && distinction ? `${distinction} (${name})` : distinction || name;
}

export function awardValue(text: string): YamlMap {
  const [, distinction = '', tourney] = AWARD.exec(text) ?? [];
  const award: YamlMap = new Map();
  if (tourney) award.set('tourney', new Map([['name', tourney]]));
  award.set('distinction', distinction);
  return award;
}
