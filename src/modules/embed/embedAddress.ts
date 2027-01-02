import {
  getFENValidationError,
  isValidHexColor,
  normalizeFEN
} from 'problemist';
import {
  getFENValidationError as getFairyProblem,
  isFairyFEN,
  normalizePositionFEN
} from 'problemist/fairy';
import { isPopeye } from 'problemist/popeye';

import { AVAILABLE_PIECE_SETS } from '@/lib/pieces/pieceSets';

export const EMBED_SIZES = [320, 480, 640] as const;
export type EmbedSize = (typeof EMBED_SIZES)[number];

const MAX_ADDRESS_LENGTH = 8000;
const SHAPES = /^(?:[A-Z\d]+-[KQRBNP](?:90|180|270)(?:\.(?!$)|$))*$/;

export interface EmbedBoard {
  fen: string;
  flipped: boolean;
  light: string;
  dark: string;
  pieces: string;
  shapes: ReadonlyMap<string, string>;
}

type EmbedRequest =
  | { board: EmbedBoard; problem?: never }
  | { board?: never; problem: string };

const normalizePosition = (fen: string) =>
  isFairyFEN(fen) ? normalizePositionFEN(fen) : normalizeFEN(fen);

function embedFenProblem(fen: string): string {
  const problem = isFairyFEN(fen)
    ? getFairyProblem(fen)
    : getFENValidationError(fen);
  if (problem) return problem;
  try {
    normalizePosition(fen);
    return '';
  } catch (error) {
    return error instanceof Error ? error.message : 'Invalid FEN';
  }
}

function findProblem(
  board: Omit<EmbedBoard, 'shapes'>,
  orientation: string,
  shapes: string
): string | null {
  if (!board.fen)
    return 'The address has no position. Add a FEN after “?fen=” or a Popeye problem after “?popeye=”.';
  const fenProblem = embedFenProblem(board.fen);
  if (fenProblem)
    return `The position is not valid: ${fenProblem.replace(/\.$/, '')}.`;
  if (orientation !== 'white' && orientation !== 'black')
    return 'The orientation must be “white” or “black”.';
  if (!isValidHexColor(board.light))
    return 'The light square color must be six hexadecimal digits, such as f0d9b5.';
  if (!isValidHexColor(board.dark))
    return 'The dark square color must be six hexadecimal digits, such as b58863.';
  if (!AVAILABLE_PIECE_SETS.some(({ id }) => id === board.pieces))
    return `The piece set must be one of: ${AVAILABLE_PIECE_SETS.map(({ id }) => id).join(', ')}.`;
  if (!SHAPES.test(shapes))
    return 'The shapes must be written like CY-Q90.LB-R90.';
  return null;
}

export function readEmbedAddress(search: string): EmbedRequest {
  const query = new URLSearchParams(search);
  const orientation = query.get('orientation') ?? 'white';
  const shapes = query.get('shapes') ?? '';
  const board = {
    fen: (query.get('popeye') ?? query.get('fen'))?.trim() ?? '',
    flipped: orientation === 'black',
    light: `#${query.get('light') ?? 'f0d9b5'}`,
    dark: `#${query.get('dark') ?? 'b58863'}`,
    pieces: query.get('pieces') ?? 'cburnett'
  };
  const problem = findProblem(board, orientation, shapes);
  return problem === null
    ? {
        board: {
          ...board,
          fen: normalizePosition(board.fen),
          shapes: new Map(
            shapes
              .split('.')
              .filter(Boolean)
              .map((entry) => entry.split('-') as [string, string])
          )
        }
      }
    : { problem };
}

function embedUrl(board: EmbedBoard, origin: string): string {
  const query = new URLSearchParams({
    [isPopeye(board.fen) ? 'popeye' : 'fen']: normalizePosition(board.fen),
    orientation: board.flipped ? 'black' : 'white',
    light: board.light.slice(1),
    dark: board.dark.slice(1),
    pieces: board.pieces
  });
  if (board.shapes.size > 0)
    query.set(
      'shapes',
      [...board.shapes].map(([walk, shape]) => `${walk}-${shape}`).join('.')
    );
  return `${origin}/embed?${query.toString()}`;
}

export function canEmbed(board: EmbedBoard, origin: string): boolean {
  return (
    embedFenProblem(board.fen) === '' &&
    embedUrl(board, origin).length <= MAX_ADDRESS_LENGTH
  );
}

export function embedCode(
  board: EmbedBoard,
  size: EmbedSize,
  origin: string
): string {
  const address = embedUrl(board, origin).replaceAll('&', '&amp;');
  return `<iframe src="${address}" width="${size}" height="${size}" style="border:0;max-width:100%;height:auto;aspect-ratio:1" loading="lazy" title="Chess position"></iframe>`;
}
