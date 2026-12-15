import {
  POPEYE_CONDITION_VARIANTS,
  popeyeLookup
} from '@/shared/constants/popeyeLanguage';

import {
  COMMAND_GROUPS,
  commandTable,
  ENGLISH,
  type PopeyeLanguage,
  type PopeyeLanguageTables,
  TABLES,
  type VariantKind
} from './tables';

type WordTable = Exclude<
  keyof PopeyeLanguageTables,
  'begin' | 'variants' | 'walks'
>;

export interface Translated {
  english: string;
  target: string;
}

export interface CommandWord {
  keyword: string;
  word: string;
}

const SQUARES = /^(?:[a-h][1-8])*$/i;

export class Translator {
  private readonly from: PopeyeLanguageTables;
  private readonly to: PopeyeLanguageTables;
  private readonly targetWalks: Readonly<Record<string, string>>;

  constructor(from: PopeyeLanguage, to: PopeyeLanguage) {
    this.from = TABLES[from];
    this.to = TABLES[to];
    this.targetWalks = Object.fromEntries(
      Object.entries(this.to.walks).map(([native, english]) => [
        english,
        native
      ])
    );
  }

  get begin(): string {
    return this.to.begin;
  }

  private index(table: readonly string[], token: string): number {
    const match = popeyeLookup(table, token);
    return match === null ? -1 : table.indexOf(match);
  }

  word(table: WordTable, token: string): Translated | null {
    const index = this.index(this.from[table], token);
    return index < 0
      ? null
      : { english: ENGLISH[table][index]!, target: this.to[table][index]! };
  }

  command(token: string, exact: boolean): CommandWord | null {
    const lower = token.toLowerCase();
    for (const group of COMMAND_GROUPS) {
      const native = commandTable(this.from, group);
      if (!native.some((entry) => entry.toLowerCase().startsWith(lower)))
        continue;
      const index = exact
        ? native.findIndex((entry) => entry.toLowerCase() === lower)
        : this.index(native, token);
      if (index < 0) return null;
      return {
        keyword: commandTable(ENGLISH, group)[index]!.toLowerCase(),
        word: commandTable(this.to, group)[index]!
      };
    }
    return null;
  }

  walk(token: string, keepCase = false): string | null {
    for (const length of [2, 1]) {
      if (token.length < length) continue;
      const code = token.slice(0, length);
      const squares = token.slice(length);
      const english = this.from.walks[code.toUpperCase()];
      const target = english ? this.targetWalks[english] : undefined;
      if (!target || !SQUARES.test(squares)) continue;
      const lower = keepCase && code === code.toLowerCase();
      return `${lower ? target.toLowerCase() : target}${squares}`;
    }
    return null;
  }

  piece(word: string): string {
    return SQUARES.test(word) ? word : (this.walk(word) ?? word);
  }

  condition(token: string): Translated | null {
    const lower = token.toLowerCase();
    return this.from.conditions.some((entry) =>
      entry.toLowerCase().startsWith(lower)
    )
      ? this.word('conditions', token)
      : this.word('extraConditions', token);
  }

  variant(token: string, kinds: readonly VariantKind[]): string | null {
    const found = new Map<string, string>();
    for (const kind of kinds) {
      const index = this.index(this.from.variants[kind] ?? [], token);
      if (index >= 0)
        found.set(
          POPEYE_CONDITION_VARIANTS[kind][index]!,
          this.to.variants[kind]![index]!
        );
    }
    return found.size === 1 ? [...found.values()][0]! : null;
  }
}
