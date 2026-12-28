import {
  isPopeye,
  POPEYE_COLOURS,
  popeyeLanguage,
  popeyeLookup,
  translatePopeye
} from 'problemist/popeye';

const DECLARATION = /(?<!\S)(t[a-z]*)\s+(\d{1,2})(?!\S)/gi;
const REMARK = /^TotalInvisible (\d{1,2})$/i;
const REMARK_COMMAND =
  /^(?:remark|condition)\s+TotalInvisible\s+(\d{1,2})\s*$/im;
const TEXT_COMMAND =
  /^\s*(?:remark|author|title|origin|award|protocol|latex|latexpieces)\b/i;
const PIECES_END = /^(?:twin|zeroposition|endproblem)\b/im;

const invisibleRemark = (count: string | number) => `TotalInvisible ${count}`;

export const invisibleCount = (remark: string): string | null =>
  REMARK.exec(remark.trim())?.[1] ?? null;

function inEnglish(source: string, edit: (english: string) => string): string {
  const language = popeyeLanguage(source) ?? 'en';
  return translatePopeye(edit(translatePopeye(source)), language);
}

export function hideInvisible(source: string): string {
  if (source.search(DECLARATION) === -1 || !isPopeye(source)) return source;
  return inEnglish(source, (english) => {
    let total = 0;
    const lines = english.split(/\r?\n/).map((line) =>
      TEXT_COMMAND.test(line)
        ? line
        : line.replaceAll(
            DECLARATION,
            (text, colour: string, count: string) => {
              if (popeyeLookup(POPEYE_COLOURS, colour) !== 'TotalInvisible')
                return text;
              total += Number(count);
              return '';
            }
          )
    );
    if (total === 0) return english;
    return lines
      .join('\n')
      .replace(
        /(?<!\S)(\S+)\s*$/,
        (end) => `\nRemark ${invisibleRemark(total)}\n${end}`
      )
      .replaceAll(/\n{2,}/g, '\n');
  });
}

export function showInvisible(source: string): string {
  if (!/TotalInvisible/i.test(source) || !isPopeye(source)) return source;
  return inEnglish(source, (english) => {
    const count = REMARK_COMMAND.exec(english)?.[1];
    if (!count) return english;
    return english
      .replace(REMARK_COMMAND, '')
      .replace(PIECES_END, (end) => `Pieces ${invisibleRemark(count)}\n${end}`)
      .replaceAll(/\n{2,}/g, '\n');
  });
}

export const declareInvisible = (source: string): string =>
  /TotalInvisible/i.test(source) && isPopeye(source)
    ? inEnglish(source, (english) =>
        english.replace(REMARK_COMMAND, 'condition TotalInvisible $1')
      )
    : source;

export function splitInvisible(remark: string): {
  count: string;
  text: string;
} {
  const lines = remark.split('\n');
  const index = lines.findIndex((line) => invisibleCount(line) !== null);
  if (index === -1) return { count: '', text: remark };
  const [line = ''] = lines.splice(index, 1);
  return { count: invisibleCount(line) ?? '', text: lines.join('\n') };
}

export const joinInvisible = (count: string, text: string): string =>
  count ? `${invisibleRemark(count)}${text ? `\n${text}` : ''}` : text;
