import {
  POPEYE_COMMANDS,
  POPEYE_PROBLEM_END,
  POPEYE_TWIN_END,
  popeyeLookup
} from '@/shared/constants/popeyeLanguage';
import type { ChessBoard } from '@/shared/types';
import {
  type PopeyeLanguage,
  popeyeLanguage
} from '@/shared/utils/popeyeTranslation';

export interface PopeyeCommand {
  keyword: string;
  value: string;
}

export interface PopeyeDocument {
  board: ChessBoard;
  commands: PopeyeCommand[];
  fenMetadata: string;
  symbols: Record<string, string>;
  language: PopeyeLanguage;
}

export const MAX_COMPOSITION_LENGTH = 32768;
export const DEFAULT_FEN_METADATA = 'w - - 0 1';

const INITIAL_COMMANDS = POPEYE_COMMANDS.filter((command) => command !== '\n');

export function popeyeCommand(token: string): string | null {
  const lower = token.toLowerCase();
  const resolved = INITIAL_COMMANDS.some((command) =>
    command.toLowerCase().startsWith(lower)
  )
    ? popeyeLookup(INITIAL_COMMANDS, token)
    : (popeyeLookup(POPEYE_PROBLEM_END, token) ??
      popeyeLookup(POPEYE_TWIN_END, token));
  return resolved?.toLowerCase() ?? null;
}

export function popeyeStipulation(commands: readonly PopeyeCommand[]) {
  for (let index = commands.length - 1; index >= 0; index--) {
    const command = commands[index]!;
    if (command.keyword === 'stipulation' || command.keyword === 'sstipulation')
      return command;
  }
  return undefined;
}

export function isPopeye(source: string): boolean {
  return popeyeLanguage(source) !== null;
}
