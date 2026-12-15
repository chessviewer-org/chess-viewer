import {
  POPEYE_CONDITION_TABLE,
  POPEYE_EXTRA_CONDITIONS,
  POPEYE_OPTION_TABLE
} from './popeyeTables';
import {
  POPEYE_CONDITION_SYNTAX,
  POPEYE_OPTION_SYNTAX
} from './popeyeVariants';

export * from './popeyeTables';
export * from './popeyeVariants';

const HIDDEN = new Set<string>(['CURRENTLYUNUSED', 'unpublishedoption']);

export interface PopeyeKeyword {
  name: string;
  syntax?: string | undefined;
}

export const POPEYE_CONDITIONS: readonly PopeyeKeyword[] = [
  ...POPEYE_CONDITION_TABLE,
  ...POPEYE_EXTRA_CONDITIONS
]
  .filter((name) => !HIDDEN.has(name))
  .map((name) => ({ name, syntax: POPEYE_CONDITION_SYNTAX[name] }));

export const POPEYE_OPTIONS: readonly PopeyeKeyword[] =
  POPEYE_OPTION_TABLE.filter((name) => !HIDDEN.has(name)).map((name) => ({
    name,
    syntax: POPEYE_OPTION_SYNTAX[name]
  }));

export function popeyeLookup(
  table: readonly string[],
  token: string
): string | null {
  if (!token) return null;
  const lower = token.toLowerCase();
  const index = table.findIndex((entry) =>
    entry.toLowerCase().startsWith(lower)
  );
  if (index < 0) return null;
  const match = table[index]!;
  if (match.length === token.length) return match;
  return table
    .slice(index + 1)
    .some((entry) => entry.toLowerCase().startsWith(lower))
    ? null
    : match;
}

export function popeyeCondition(token: string): string | null {
  const lower = token.toLowerCase();
  return POPEYE_CONDITION_TABLE.some((entry) =>
    entry.toLowerCase().startsWith(lower)
  )
    ? popeyeLookup(POPEYE_CONDITION_TABLE, token)
    : popeyeLookup(POPEYE_EXTRA_CONDITIONS, token);
}

export function popeyeOption(token: string): string | null {
  return popeyeLookup(POPEYE_OPTION_TABLE, token);
}
