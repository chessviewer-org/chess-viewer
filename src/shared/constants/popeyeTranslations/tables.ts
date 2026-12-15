export type PopeyeForeignLanguage = 'fr' | 'de';

export interface PopeyeLanguageTables {
  begin: string;
  problemEnd: readonly string[];
  twinEnd: readonly string[];
  commands: readonly string[];
  colours: readonly string[];
  attributes: readonly string[];
  conditions: readonly string[];
  extraConditions: readonly string[];
  options: readonly string[];
  twinnings: readonly string[];
  variants: Readonly<Record<string, readonly string[]>>;
  walks: Readonly<Record<string, string>>;
}

export const words = (text: string): readonly string[] =>
  text.trim().split(/\s+/);

export const pairs = (text: string): Readonly<Record<string, string>> =>
  Object.fromEntries(words(text).map((pair) => pair.split(':')));
