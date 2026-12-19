import { takesCirceVariants, takesWalks } from '@/lib/popeye/popeyeKeywords';

import { VARIANT_KINDS } from './tables';
import type { Translator } from './translator';

export interface Command {
  keyword: string;
  word: string;
  words: string[];
}

const TWIN_COMMANDS = new Set(['twin', 'zeroposition']);
const VERBATIM_TWINNINGS = new Set(['stipulation', 'sstipulation']);

function pieces(t: Translator, words: readonly string[]): string[] {
  let flagged = false;
  return words.map((word) => {
    const colour = t.word('colours', word);
    if (colour) {
      flagged = true;
      return colour.target;
    }
    const attribute = flagged ? t.word('attributes', word) : null;
    if (attribute) return attribute.target;
    flagged = false;
    return t.piece(word);
  });
}

function forsyth(t: Translator, words: readonly string[]): string[] {
  return words.map((word) =>
    word.replaceAll(
      /\.([a-z0-9]{2})|[a-z]/gi,
      (whole: string, pair: string | undefined) =>
        pair ? `.${t.walk(pair, true) ?? pair}` : (t.walk(whole, true) ?? whole)
    )
  );
}

function conditions(t: Translator, words: readonly string[]): string[] {
  let keyword: string | null = null;
  return words.map((word) => {
    const walk = keyword && takesWalks(keyword) ? t.walk(word) : null;
    if (walk) return walk;
    const circe =
      keyword && takesCirceVariants(keyword)
        ? t.variant(word, ['circe'])
        : null;
    if (circe) return circe;
    const condition = t.condition(word);
    if (condition) {
      keyword = condition.english;
      return condition.target;
    }
    return (keyword && t.variant(word, VARIANT_KINDS)) || word;
  });
}

function options(t: Translator, words: readonly string[]): string[] {
  let keyword: string | null = null;
  return words.map((word) => {
    const walk = keyword && takesWalks(keyword) ? t.walk(word) : null;
    if (walk) return walk;
    const option = t.word('options', word);
    if (!option) return word;
    keyword = option.english;
    return option.target;
  });
}

function twins(t: Translator, words: readonly string[]): string[] {
  const result: string[] = [];
  let twinning = '';
  let segment: string[] = [];
  const flush = () => {
    if (twinning === 'condition') result.push(...conditions(t, segment));
    else if (VERBATIM_TWINNINGS.has(twinning)) result.push(...segment);
    else
      result.push(
        ...segment.map(
          (word) => t.word('colours', word)?.target ?? t.piece(word)
        )
      );
    segment = [];
  };
  for (const word of words) {
    const next = VERBATIM_TWINNINGS.has(twinning)
      ? null
      : t.word('twinnings', word);
    if (!next) {
      segment.push(word);
      continue;
    }
    flush();
    twinning = next.english;
    result.push(next.target);
  }
  flush();
  return result;
}

export function commandValue(t: Translator, command: Command): string {
  const { keyword, words } = command;
  if (keyword === 'pieces') return pieces(t, words).join(' ');
  if (keyword === 'forsyth') return forsyth(t, words).join(' ');
  if (keyword === 'condition') return conditions(t, words).join(' ');
  if (keyword === 'option') return options(t, words).join(' ');
  if (TWIN_COMMANDS.has(keyword)) return twins(t, words).join(' ');
  return words.join(' ');
}
