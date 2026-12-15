import {
  FAIRY_ATTRIBUTES,
  FAIRY_WALKS
} from '@/shared/constants/fairyCatalogue';
import {
  POPEYE_BEGIN,
  POPEYE_COLOURS,
  POPEYE_COMMANDS,
  POPEYE_CONDITION_TABLE,
  POPEYE_CONDITION_VARIANTS,
  POPEYE_EXTRA_CONDITIONS,
  POPEYE_OPTION_TABLE,
  POPEYE_PROBLEM_END,
  POPEYE_TWIN_END,
  POPEYE_TWINNINGS
} from '@/shared/constants/popeyeLanguage';
import {
  POPEYE_FOREIGN_TABLES,
  type PopeyeForeignLanguage,
  type PopeyeLanguageTables
} from '@/shared/constants/popeyeTranslations';

export type PopeyeLanguage = 'en' | PopeyeForeignLanguage;
export type CommandGroup = 'commands' | 'problemEnd' | 'twinEnd';
export type VariantKind = keyof typeof POPEYE_CONDITION_VARIANTS;
export type { PopeyeLanguageTables };

export const ENGLISH: PopeyeLanguageTables = {
  begin: POPEYE_BEGIN[0],
  problemEnd: POPEYE_PROBLEM_END,
  twinEnd: POPEYE_TWIN_END,
  commands: POPEYE_COMMANDS,
  colours: POPEYE_COLOURS,
  attributes: FAIRY_ATTRIBUTES,
  conditions: POPEYE_CONDITION_TABLE,
  extraConditions: POPEYE_EXTRA_CONDITIONS,
  options: POPEYE_OPTION_TABLE,
  twinnings: POPEYE_TWINNINGS,
  variants: POPEYE_CONDITION_VARIANTS,
  walks: Object.fromEntries(FAIRY_WALKS.map(({ code }) => [code, code]))
};

export const TABLES: Record<PopeyeLanguage, PopeyeLanguageTables> = {
  en: ENGLISH,
  ...POPEYE_FOREIGN_TABLES
};

export const VARIANT_KINDS = Object.keys(
  POPEYE_CONDITION_VARIANTS
) as VariantKind[];

export const COMMAND_GROUPS: readonly CommandGroup[] = [
  'commands',
  'problemEnd',
  'twinEnd'
];

export const commandTable = (
  tables: PopeyeLanguageTables,
  group: CommandGroup
): string[] => tables[group].filter((entry) => entry !== '\n');

const isAbbreviation = (token: string, keyword: string) =>
  token.length >= 3 && keyword.toLowerCase().startsWith(token.toLowerCase());

export function popeyeLanguage(source: string): PopeyeLanguage | null {
  const token = /^\s*(\S+)/.exec(source)?.[1] ?? '';
  const languages = Object.keys(TABLES) as PopeyeLanguage[];
  return (
    languages.find((language) =>
      isAbbreviation(token, TABLES[language].begin)
    ) ?? null
  );
}
