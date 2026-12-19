import { type Command, commandValue } from './grammar';
import { type PopeyeLanguage, popeyeLanguage, TABLES } from './tables';
import { type CommandWord, Translator } from './translator';

export { type PopeyeLanguage, popeyeLanguage };

const LINE_COMMANDS = new Set([
  'remark',
  'author',
  'title',
  'origin',
  'award',
  'protocol',
  'latex',
  'latexpieces',
  'twin',
  'zeroposition'
]);
const PROBLEM_ENDS = new Set(['nextproblem', 'endproblem']);

function readCommands(source: string, t: Translator): Command[] {
  const commands: Command[] = [];
  let open = false;
  for (const raw of source.split(/\r?\n/)) {
    const words = raw.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    if (!open && popeyeLanguage(words[0]!) === null) continue;
    const lead: CommandWord | null = open
      ? t.command(words[0]!, false)
      : { keyword: 'beginproblem', word: t.begin };
    if (lead) {
      commands.push({ ...lead, words: [] });
      words.shift();
      open = lead.keyword !== 'endproblem';
    }
    for (const word of words) {
      if (!open) break;
      const current = commands.at(-1)!;
      const next = LINE_COMMANDS.has(current.keyword)
        ? null
        : t.command(word, true);
      if (next) commands.push({ ...next, words: [] });
      else current.words.push(word);
      if (next?.keyword === 'endproblem') open = false;
    }
  }
  return commands;
}

function write(commands: readonly Command[], t: Translator): string {
  return commands
    .map((command) => `${command.word} ${commandValue(t, command)}`.trim())
    .join('\n');
}

export function translatePopeye(
  source: string,
  to: PopeyeLanguage = 'en'
): string {
  const from = popeyeLanguage(source);
  if (!from || from === to) return source;
  const translator = new Translator(from, to);
  return write(readCommands(source, translator), translator);
}

export function popeyeProblems(source: string): string[] {
  const language = popeyeLanguage(source);
  if (!language) return [];
  const t = new Translator(language, language);
  const end = t.command(TABLES[language].problemEnd[0]!, true)!;
  const problems: Command[][] = [];
  let current: Command[] = [];
  for (const command of readCommands(source, t)) {
    if (command.keyword === 'beginproblem') current = [command];
    else if (PROBLEM_ENDS.has(command.keyword)) {
      problems.push([...current, { ...end, words: [] }]);
      current = current.slice(0, 1);
    } else current.push(command);
  }
  return problems.length === 1
    ? [source.trim()]
    : problems.map((problem) => write(problem, t));
}
