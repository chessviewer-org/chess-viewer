import { LATEX_MAX_POSITIONS } from '@chessviewer-org/chess-viewer';

import { POPEYE_FOREIGN_TABLES } from '@/shared/constants/popeyeTranslations';
import {
  parseFEN,
  positionContext,
  serializePosition
} from '@/shared/utils/fenParser';
import { consumeStagedPositions } from '@/shared/utils/latexHandoff';
import { isPopeye } from '@/shared/utils/popeye';

import { usableFen } from './fenCheck';
import {
  DEFAULT_ARROW_COLOR,
  DEFAULT_RING_COLOR,
  DEFAULT_SETTINGS,
  DEFAULT_SQUARE_COLOR,
  LATEX_PROJECT_VERSION,
  type LatexProject,
  type StudioPosition,
  TEXT_LIMIT
} from './projectModel';

const BULK_FIELD_SEPARATOR = '|';

let idCounter = 0;

export function newProjectId(): string {
  return `project-${newPositionId()}`;
}

export function newPositionId(): string {
  idCounter += 1;
  return `p${Date.now().toString(36)}${idCounter.toString(36)}`;
}

export function createPosition(
  fen: string,
  extras: Partial<Omit<StudioPosition, 'id' | 'fen'>> = {}
): StudioPosition {
  return {
    fen,
    flipped: false,
    caption: '',
    author: '',
    source: '',
    award: '',
    stipulation: '',
    remark: '',
    dedication: '',
    after: '',
    version: '',
    condition: '',
    twins: '',
    solution: '',
    squares: '',
    rings: '',
    arrows: '',
    squareColor: DEFAULT_SQUARE_COLOR,
    ringColor: DEFAULT_RING_COLOR,
    arrowColor: DEFAULT_ARROW_COLOR,
    white: '',
    black: '',
    event: '',
    date: '',
    captionStyle: null,
    ...extras,
    id: newPositionId()
  };
}

const POPEYE_CREDITS = {
  author: 'author',
  origin: 'source',
  award: 'award',
  stipulation: 'stipulation',
  sstipulation: 'stipulation',
  remark: 'remark'
} as const satisfies Record<string, keyof StudioPosition>;

type PopeyeCredits = Partial<
  Pick<StudioPosition, (typeof POPEYE_CREDITS)[keyof typeof POPEYE_CREDITS]>
>;

function isCreditKeyword(
  keyword: string
): keyword is keyof typeof POPEYE_CREDITS {
  return Object.hasOwn(POPEYE_CREDITS, keyword);
}

export function splitPopeyeCredits(fen: string): {
  fen: string;
  credits: PopeyeCredits;
} {
  if (!isPopeye(fen) || usableFen(fen) === null) return { fen, credits: {} };
  const context = positionContext(fen);
  const commands = context.commands ?? [];
  const values = new Map<keyof PopeyeCredits, string[]>();
  for (const { keyword, value } of commands) {
    if (!isCreditKeyword(keyword) || !value.trim()) continue;
    const field = POPEYE_CREDITS[keyword];
    values.set(field, [...(values.get(field) ?? []), value.trim()]);
  }
  const credits: PopeyeCredits = {};
  for (const [field, list] of values) {
    const text =
      field === 'stipulation'
        ? list.at(-1)!
        : list.join(field === 'remark' ? ' ' : '; ');
    if (text.length <= TEXT_LIMIT) credits[field] = text;
  }
  if (!Object.keys(credits).length) return { fen, credits };
  return {
    fen: serializePosition(parseFEN(fen), {
      ...context,
      commands: commands.filter(
        ({ keyword }) =>
          !isCreditKeyword(keyword) || !(POPEYE_CREDITS[keyword] in credits)
      )
    }),
    credits
  };
}

export function createDefaultProject(): LatexProject {
  return {
    id: newProjectId(),
    version: LATEX_PROJECT_VERSION,
    positions: [],
    selectedId: '',
    settings: { ...DEFAULT_SETTINGS }
  };
}

export function textField<K extends string>(
  key: K,
  value: string
): Partial<Record<K, string>> {
  const trimmed = value.trim();
  return trimmed ? ({ [key]: trimmed } as Record<K, string>) : {};
}

const LANGUAGES = Object.values(POPEYE_FOREIGN_TABLES);
const PROBLEM_BEGIN = ['BeginProblem', ...LANGUAGES.map((t) => t.begin)];
const PROBLEM_END = ['EndProblem', ...LANGUAGES.map((t) => t.problemEnd[0]!)];
const ENTRY_BEGIN = new RegExp(`^\\s*(?:${PROBLEM_BEGIN.join('|')})\\b`, 'i');
const ENTRY_END = new RegExp(`\\b(?:${PROBLEM_END.join('|')})\\b`, 'i');

function bulkEntries(text: string): string[] {
  const lines = text.split(/\r?\n/);
  const closes = lines.map((line) => ENTRY_END.test(line));
  const entries: string[] = [];
  let close = 0;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]!;
    if (!ENTRY_BEGIN.test(line)) {
      entries.push(line);
      continue;
    }
    close = Math.max(close, index);
    while (close < lines.length && !closes[close]) close++;
    if (close === lines.length) {
      entries.push(line);
      continue;
    }
    entries.push(lines.slice(index, close + 1).join('\n'));
    index = close;
  }
  return entries;
}

export function parseBulkInput(text: string): StudioPosition[] {
  const result: StudioPosition[] = [];
  for (const rawLine of bulkEntries(text)) {
    const line = rawLine.trim();
    if (!line) continue;
    const [fen = '', author = '', source = '', stipulation = ''] = line
      .split(BULK_FIELD_SEPARATOR)
      .map((part) => part.trim());
    if (usableFen(fen) === null) continue;
    const split = splitPopeyeCredits(fen);
    result.push(
      createPosition(split.fen, {
        ...split.credits,
        ...textField('author', author.slice(0, TEXT_LIMIT)),
        ...textField('source', source.slice(0, TEXT_LIMIT)),
        ...textField('stipulation', stipulation.slice(0, TEXT_LIMIT))
      })
    );
    if (result.length >= LATEX_MAX_POSITIONS) break;
  }
  return result;
}

export function invalidBulkEntries(text: string): number {
  return bulkEntries(text).filter((entry) => {
    const fen = entry.trim().split(BULK_FIELD_SEPARATOR, 1)[0]?.trim() ?? '';
    return entry.trim() && usableFen(fen) === null;
  }).length;
}

export function takeStagedPositions(): StudioPosition[] {
  return consumeStagedPositions()
    .filter((entry) => usableFen(entry.fen) !== null)
    .map((entry) => {
      const { fen, credits } = splitPopeyeCredits(entry.fen);
      return createPosition(fen, {
        ...credits,
        flipped: entry.flipped,
        caption: entry.caption,
        solution: entry.solution
      });
    });
}
