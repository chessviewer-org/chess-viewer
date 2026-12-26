import type { Catalog, CountedPhrase, Phrase } from './catalog';
import type { LanguageCode } from './languages';

type Value = string | number;
export type Placeholder<Text extends string> =
  Text extends `${string}{${infer Name}}${infer Rest}`
    ? Name | Placeholder<Rest>
    : never;
type Values<Text extends string> = [Placeholder<Text>] extends [never]
  ? []
  : [values: Readonly<Record<Placeholder<Text>, Value>>];

export type Label = Exclude<Phrase, `${string}{${string}`>;

let current: LanguageCode = 'en';
let catalog: Catalog | null = null;
let plurals = new Intl.PluralRules('en');
let dateLocale = regionalLocale('en');

function regionalLocale(code: LanguageCode): string {
  if (navigator.language.startsWith(code)) return navigator.language;
  return code === 'ar' ? 'ar-u-nu-latn' : code;
}

export const languageCode = () => current;

export function setCatalog(code: LanguageCode, next: Catalog | null) {
  current = code;
  catalog = next;
  plurals = new Intl.PluralRules(code);
  dateLocale = regionalLocale(code);
}

function fill(text: string, values: Readonly<Record<string, Value>> = {}) {
  return text.replaceAll(/\{(\w+)\}/g, (placeholder, name: string) =>
    String(values[name] ?? placeholder)
  );
}

export function t<Text extends Phrase>(
  phrase: Text,
  ...[values]: Values<Text>
): string {
  return fill(tKnown(phrase), values);
}

export function tCount(
  one: string,
  many: CountedPhrase,
  count: number
): string {
  const category = plurals.select(count);
  const forms = catalog?.[many];
  const english = category === 'one' ? one : many;
  return fill(forms ? (forms[category] ?? forms.other) : english, { count });
}

export function tKnown(text: string): string {
  if (!catalog || !Object.hasOwn(catalog, text)) return text;
  const translation = catalog[text as Phrase];
  return typeof translation === 'string' ? translation : text;
}

export function tLabels<Option extends { readonly label: Label }>(
  options: readonly Option[]
): Array<Omit<Option, 'label'> & { label: string }> {
  return options.map((option) => ({ ...option, label: t(option.label) }));
}

export function tDate(
  date: Date | number,
  options: Intl.DateTimeFormatOptions
): string {
  return new Intl.DateTimeFormat(dateLocale, options).format(date);
}
