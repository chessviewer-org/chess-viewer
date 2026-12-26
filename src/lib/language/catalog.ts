import type { catalog } from './catalogs/az';

type Reference = typeof catalog;

export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & {
  other: string;
};

export type Catalog = {
  readonly [Key in keyof Reference]: Reference[Key] extends string
    ? string
    : PluralForms;
};

export type Phrase = {
  [Key in keyof Reference]: Reference[Key] extends string ? Key : never;
}[keyof Reference];

export type CountedPhrase = Exclude<keyof Reference, Phrase>;
