import { fairyWalk } from '@/lib/chess/fairyCells';
import {
  POPEYE_CONDITION_VARIANTS,
  popeyeCondition,
  popeyeLookup,
  popeyeOption
} from '@/lib/popeye/popeyeLanguage';

export interface KeywordGrammar {
  resolve: (token: string) => string | null;
  consumes: (keyword: string, token: string) => boolean;
}

export interface KeywordSegment {
  keyword: string | null;
  tokens: string[];
}

const CIRCE_BASES = new Set([
  'Circe',
  'AntiCirce',
  'MarsCirce',
  'AntiMarsCirce',
  'ImmunChess',
  'PhantomChess',
  'GenevaChess',
  'PADChess'
]);
const WALK_LISTS = new Set([
  'PromOnly',
  'Football',
  'Immobilio',
  'VaultingKings',
  'WhiteVaultingKing',
  'BlackVaultingKing',
  'ChameleonChess',
  'ChameleonCirce',
  'ChameleonSequence',
  'AprilChess',
  'KoeKo',
  'AntiKoeko',
  'LastCapture',
  'KeepMatingPiece'
]);

export function takesWalks(keyword: string): boolean {
  return WALK_LISTS.has(keyword) || CIRCE_BASES.has(keyword);
}

export function takesCirceVariants(keyword: string): boolean {
  return CIRCE_BASES.has(keyword);
}

function consumesWalk(keyword: string, token: string) {
  return takesWalks(keyword) && !!fairyWalk(token.replace(/[a-h][1-8]$/i, ''));
}

export const CONDITION_GRAMMAR: KeywordGrammar = {
  resolve: popeyeCondition,
  consumes: (keyword, token) =>
    consumesWalk(keyword, token) ||
    (takesCirceVariants(keyword) &&
      !!popeyeLookup(POPEYE_CONDITION_VARIANTS.circe, token))
};

export const OPTION_GRAMMAR: KeywordGrammar = {
  resolve: popeyeOption,
  consumes: consumesWalk
};

export function keywordSegments(
  line: string,
  grammar: KeywordGrammar
): KeywordSegment[] {
  const result: KeywordSegment[] = [];
  for (const token of line.trim().split(/\s+/).filter(Boolean)) {
    const current = result.at(-1);
    const keyword =
      current?.keyword && grammar.consumes(current.keyword, token)
        ? null
        : grammar.resolve(token);
    if (keyword || !current) result.push({ keyword, tokens: [token] });
    else current.tokens.push(token);
  }
  return result;
}

export function selectedKeywords(
  text: string,
  grammar: KeywordGrammar
): Set<string> {
  const selected = new Set<string>();
  for (const line of text.split(/\r?\n/))
    for (const { keyword } of keywordSegments(line, grammar))
      if (keyword) selected.add(keyword);
  return selected;
}

export interface KeywordItem {
  keyword: string | null;
  text: string;
}

export function keywordItems(
  text: string,
  grammar: KeywordGrammar
): KeywordItem[] {
  return text.split(/\r?\n/).flatMap((line) =>
    keywordSegments(line, grammar).map(({ keyword, tokens }) => ({
      keyword,
      text: tokens.join(' ')
    }))
  );
}

export const itemsText = (items: readonly KeywordItem[]) =>
  items.map(({ text }) => text).join('\n');

export function unknownKeyword(
  text: string,
  grammar: KeywordGrammar
): { line: number; token: string } | null {
  for (const [index, line] of text.split(/\r?\n/).entries()) {
    const [first] = keywordSegments(line, grammar);
    if (first && !first.keyword)
      return { line: index + 1, token: first.tokens[0]! };
  }
  return null;
}
