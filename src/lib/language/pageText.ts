import type { LanguageCode } from './languages';
import { languageCode } from './translate';

export type Translated<Text> = Text extends string
  ? string
  : { readonly [Key in keyof Text]: Translated<Text[Key]> };

export interface PageText<Text = unknown> {
  load: () => Promise<void>;
  read: () => Text;
}

const used = new Set<(code: LanguageCode) => Promise<void>>();
let wanted: LanguageCode = 'en';

export function wantLanguage(code: LanguageCode) {
  wanted = code;
}

export async function loadPageTexts(code: LanguageCode): Promise<void> {
  wantLanguage(code);
  await Promise.all([...used].map((load) => load(code)));
}

export function pageText<Text>(
  loaders: Readonly<Record<LanguageCode, () => Promise<Text>>>
): PageText<Text> {
  const texts = new Map<LanguageCode, Text>();

  async function loadText(code: LanguageCode) {
    if (!texts.has(code)) texts.set(code, await loaders[code]());
  }

  return {
    load: () => {
      used.add(loadText);
      return loadText(wanted);
    },
    read: () => {
      const text = texts.get(languageCode()) ?? [...texts.values()][0];
      if (text === undefined)
        throw new Error('The page text was read before it was loaded');
      return text;
    }
  };
}
