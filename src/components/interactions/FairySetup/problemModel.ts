import { POPEYE_TWINNINGS } from '@/shared/constants/popeyeLanguage';
import {
  parseFEN,
  positionContext,
  serializePosition,
  validateFEN
} from '@/shared/utils/fenParser';
import { popeyeStipulation } from '@/shared/utils/popeye';
import {
  CONDITION_GRAMMAR,
  type KeywordGrammar,
  OPTION_GRAMMAR,
  unknownKeyword
} from '@/shared/utils/popeyeKeywords';

type Command = { keyword: string; value: string };

export const METADATA_KEYS = [
  'author',
  'title',
  'origin',
  'remark',
  'twin'
] as const;
export type MetadataKey = (typeof METADATA_KEYS)[number];

export const METADATA_LABELS: Record<MetadataKey, string> = {
  author: 'Author',
  title: 'Title',
  origin: 'Source',
  remark: 'Remark',
  twin: 'Twins'
};

const DECLARATIONS: ReadonlyArray<
  readonly ['conditions' | 'options', 'condition' | 'option', KeywordGrammar]
> = [
  ['conditions', 'condition', CONDITION_GRAMMAR],
  ['options', 'option', OPTION_GRAMMAR]
];

const PROBLEM_KEYWORDS = new Set<string>([
  'stipulation',
  'sstipulation',
  'condition',
  'option',
  'zeroposition',
  ...METADATA_KEYS
]);

export interface ProblemFields {
  stipulation: string;
  structured: boolean;
  conditions: string;
  options: string;
  metadata: Record<MetadataKey, string>;
}

export interface ProblemError {
  field: 'stipulation' | 'conditions' | 'options' | 'twin' | 'position';
  message: string;
}

export type ApplyResult =
  | { value: string; error?: undefined }
  | { error: ProblemError };

const commandLines = (commands: Command[], keyword: string) =>
  commands
    .filter((command) => command.keyword === keyword)
    .map((command) => command.value)
    .join('\n');

const ZERO_LINE = /^zero(?:position)?\s+/i;

const twinLines = (commands: Command[]) =>
  commands
    .filter(({ keyword }) => keyword === 'zeroposition' || keyword === 'twin')
    .map(({ keyword, value }) =>
      keyword === 'zeroposition' ? `Zero ${value}` : value
    )
    .join('\n');

const splitLines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

export function readProblem(commandsKey: string | null): ProblemFields {
  const commands = JSON.parse(commandsKey ?? '[]') as Command[];
  const stipulation = popeyeStipulation(commands);
  return {
    stipulation: stipulation?.value ?? '',
    structured: stipulation?.keyword === 'sstipulation',
    conditions: commandLines(commands, 'condition'),
    options: commandLines(commands, 'option'),
    metadata: Object.fromEntries(
      METADATA_KEYS.map((key) => [
        key,
        key === 'twin' ? twinLines(commands) : commandLines(commands, key)
      ])
    ) as ProblemFields['metadata']
  };
}

function problemCommands(draft: ProblemFields): Command[] {
  const stipulation = draft.stipulation.trim();
  return [
    ...(stipulation
      ? [
          {
            keyword: draft.structured ? 'sstipulation' : 'stipulation',
            value: stipulation
          }
        ]
      : []),
    ...splitLines(draft.conditions).map((value) => ({
      keyword: 'condition',
      value
    })),
    ...splitLines(draft.options).map((value) => ({
      keyword: 'option',
      value
    })),
    ...METADATA_KEYS.flatMap((keyword) =>
      splitLines(draft.metadata[keyword]).map((value) => {
        const zero = keyword === 'twin' && ZERO_LINE.exec(value);
        return zero
          ? { keyword: 'zeroposition', value: value.slice(zero[0].length) }
          : { keyword, value };
      })
    )
  ];
}

export const isProblemDirty = (a: ProblemFields, b: ProblemFields) =>
  a.stipulation !== b.stipulation ||
  a.structured !== b.structured ||
  a.conditions !== b.conditions ||
  a.options !== b.options ||
  METADATA_KEYS.some((key) => a.metadata[key] !== b.metadata[key]);

function unknownTwinning(text: string): string | null {
  for (const line of splitLines(text)) {
    const [token = ''] = line
      .replace(/^[a-z]{1,2}\)\s*/i, '')
      .replace(ZERO_LINE, '')
      .split(/\s+/);
    const known =
      /^zero(?:position)?$/i.test(token) ||
      POPEYE_TWINNINGS.some((keyword) =>
        keyword.toLowerCase().startsWith(token.toLowerCase())
      );
    if (!known) return token;
  }
  return null;
}

export function applyProblem(fen: string, draft: ProblemFields): ApplyResult {
  if (!validateFEN(fen))
    return {
      error: {
        field: 'position',
        message: 'Correct the position notation before applying this problem.'
      }
    };

  for (const [field, keyword, grammar] of DECLARATIONS) {
    const unknown = unknownKeyword(draft[field], grammar);
    if (unknown)
      return {
        error: {
          field,
          message: `Popeye does not recognise the ${keyword} “${unknown.token}”, or the abbreviation is ambiguous.`
        }
      };
  }

  const twinning = unknownTwinning(draft.metadata.twin);
  if (twinning)
    return {
      error: {
        field: 'twin',
        message: `Popeye does not recognise the twinning “${twinning}”. Start each line with a twinning such as Move or Remove.`
      }
    };

  const context = positionContext(fen);
  const value = serializePosition(parseFEN(fen), {
    ...context,
    commands: [
      ...(context.commands ?? []).filter(
        (command) => !PROBLEM_KEYWORDS.has(command.keyword)
      ),
      ...problemCommands(draft)
    ]
  });
  if (!validateFEN(value))
    return {
      error: {
        field: 'position',
        message:
          'The problem could not be applied. Check the stipulation and conditions.'
      }
    };
  return { value };
}

export function problemStatus(
  error: ProblemError | null,
  dirty: boolean,
  applied: boolean
): { state: 'error' | 'dirty' | 'saved'; status: string } {
  if (error)
    return {
      state: 'error',
      status:
        error.field === 'position'
          ? error.message
          : 'Review the highlighted section.'
    };
  if (dirty)
    return { state: 'dirty', status: 'Changes are not on the board yet.' };
  return {
    state: 'saved',
    status: applied ? 'Applied to the board.' : 'The board shows this problem.'
  };
}
