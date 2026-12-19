import type { AnalysisStatus, PreviewMove } from '@/lib/engines/core/types';

const STATUSES: ReadonlySet<string> = new Set<AnalysisStatus>([
  'complete',
  'stopped',
  'timeout'
]);
const MAX_TEXT = 8 * 1024 * 1024;

type Field =
  | 'status'
  | 'message'
  | 'elapsedMs'
  | 'output'
  | 'moves'
  | 'files'
  | 'name'
  | 'content'
  | 'score'
  | 'depth'
  | 'nodes'
  | 'download'
  | 'lines'
  | 'id'
  | 'key'
  | 'variations'
  | 'text'
  | 'board'
  | 'fen'
  | 'animation'
  | 'intent'
  | 'before'
  | 'motions'
  | 'piece'
  | 'removed'
  | 'path'
  | 'from'
  | 'to'
  | 'capture'
  | 'via'
  | 'exchange';
type Fields = Partial<Record<Field, unknown>>;

export const isRecord = (value: unknown): value is Fields =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export const isText = (value: unknown, max = MAX_TEXT): value is string =>
  typeof value === 'string' && value.length <= max;

const isSquare = (value: unknown) =>
  Number.isInteger(value) && Number(value) >= -1 && Number(value) < 64;

export function isBoard(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.length === 8 &&
    value.every(
      (rank) =>
        Array.isArray(rank) &&
        rank.length === 8 &&
        rank.every((cell) => isText(cell, 64))
    )
  );
}

function isAnimation(value: unknown): boolean {
  return (
    isRecord(value) &&
    isBoard(value.before) &&
    Array.isArray(value.motions) &&
    value.motions.every(
      (motion) =>
        isRecord(motion) &&
        Number.isInteger(motion.id) &&
        isText(motion.piece, 64) &&
        typeof motion.removed === 'boolean' &&
        Array.isArray(motion.path) &&
        motion.path.every(isSquare)
    )
  );
}

export function isPreviewMove(value: unknown): value is PreviewMove {
  return (
    isRecord(value) &&
    isText(value.text, 512) &&
    isBoard(value.board) &&
    (value.before === undefined || isBoard(value.before)) &&
    (value.fen === undefined || isText(value.fen, 4096)) &&
    (value.animation === undefined || isAnimation(value.animation)) &&
    (value.intent === undefined ||
      (isRecord(value.intent) &&
        isSquare(value.intent.from) &&
        isSquare(value.intent.to) &&
        isSquare(value.intent.capture) &&
        isSquare(value.intent.via) &&
        typeof value.intent.exchange === 'boolean'))
  );
}

export function restoredBase(value: unknown): Fields | null {
  return isRecord(value) &&
    typeof value.status === 'string' &&
    STATUSES.has(value.status) &&
    isText(value.message, 4096) &&
    Number.isFinite(value.elapsedMs)
    ? value
    : null;
}
