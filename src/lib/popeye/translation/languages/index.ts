import { DE } from './de';
import { FR } from './fr';
import type { PopeyeForeignLanguage, PopeyeLanguageTables } from './tables';

export type { PopeyeForeignLanguage, PopeyeLanguageTables } from './tables';

export const POPEYE_FOREIGN_TABLES: Record<
  PopeyeForeignLanguage,
  PopeyeLanguageTables
> = { fr: FR, de: DE };
