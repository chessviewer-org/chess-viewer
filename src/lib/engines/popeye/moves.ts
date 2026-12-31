import { parseFEN, validateFENDetailed } from 'problemist/fairy';
import {
  assertNativePieces,
  DEFAULT_ANALYSIS_SETTINGS,
  isPopeye,
  keywordSegments,
  OPTION_GRAMMAR,
  parsePopeye,
  popeyeFenOptions,
  type PopeyeMove,
  serializePopeye
} from 'problemist/popeye';

import { PopeyeClient } from './client';

const LEGALITY_OPTIONS = new Set([
  'NoCastling',
  'EnPassant',
  'CastlingMutuallyExclusive',
  'NoWk',
  'NoBk'
]);

export interface PreviousMove {
  from: number;
  to: number;
}

export function buildMoveInput(fen: string, side: 'w' | 'b'): string {
  if (!validateFENDetailed(fen).isValid)
    throw new Error('Enter a valid position first.');
  const board = parseFEN(fen);
  assertNativePieces(board);
  const commands = (
    isPopeye(fen) ? parsePopeye(fen).commands : popeyeFenOptions(fen)
  )
    .filter(({ keyword }) => keyword === 'condition' || keyword === 'option')
    .map(({ keyword, value }) => ({
      keyword,
      value:
        keyword === 'option'
          ? keywordSegments(value, OPTION_GRAMMAR)
              .filter(({ keyword }) => keyword && LEGALITY_OPTIONS.has(keyword))
              .flatMap(({ tokens }) => tokens)
              .join(' ')
          : value
    }))
    .filter(({ value }) => value.length > 0);
  commands.push(
    { keyword: 'stipulation', value: '~1' },
    {
      keyword: 'option',
      value: side === 'b' ? 'NoBoard HalfDuplex' : 'NoBoard'
    }
  );
  return serializePopeye(board, { commands, fenMetadata: '' });
}

export function matchingMoves(
  moves: readonly PopeyeMove[],
  from: number,
  to: number
): PopeyeMove[] {
  return moves.filter(
    ({ intent }) =>
      (intent.from === from && (intent.to === to || intent.via === to)) ||
      (intent.exchange && intent.to === from && intent.from === to)
  );
}

function withChecks(moves: readonly PopeyeMove[], output: string) {
  const checks = new Set(
    [...output.matchAll(/^\s*1\.(.+) \+(?: |$)/gm)].map(([, text]) => text)
  );
  return moves.map((move) =>
    checks.has(move.text) ? { ...move, text: `${move.text} +` } : move
  );
}

export class PopeyeMoveResolver {
  private client: PopeyeClient | null = null;
  private reject: ((error: Error) => void) | null = null;
  private cached: { key: string; moves: PopeyeMove[] } | null = null;

  cancel() {
    this.client?.destroy();
    this.client = null;
    this.reject?.(new DOMException('Position changed', 'AbortError'));
    this.reject = null;
  }

  async resolve(
    fen: string,
    side: 'w' | 'b',
    from: number,
    to: number,
    previousMove?: PreviousMove
  ): Promise<PopeyeMove[]> {
    return matchingMoves(
      await this.legalMoves(fen, side, previousMove),
      from,
      to
    );
  }

  async legalMoves(
    fen: string,
    side: 'w' | 'b',
    previousMove?: PreviousMove
  ): Promise<PopeyeMove[]> {
    this.cancel();
    const key = JSON.stringify([fen, side, previousMove]);
    if (this.cached?.key === key) return this.cached.moves;
    const input = buildMoveInput(fen, side);
    return new Promise<PopeyeMove[]>((resolve, reject) => {
      this.reject = reject;
      const client = new PopeyeClient((state) => {
        if (
          state.status === 'complete' &&
          !/Partial solution/i.test(state.output)
        ) {
          this.reject = null;
          this.client = null;
          const moves = withChecks(state.moves, state.output);
          this.cached = { key, moves };
          resolve(moves);
        } else if (
          ['error', 'timeout', 'stopped', 'complete'].includes(state.status)
        ) {
          this.reject = null;
          this.client = null;
          reject(
            new Error(state.message || 'Popeye could not check this move.')
          );
        }
      });
      this.client = client;
      client.start(
        input,
        { ...DEFAULT_ANALYSIS_SETTINGS, seconds: 5, memoryMb: 16 },
        previousMove
      );
    });
  }
}
