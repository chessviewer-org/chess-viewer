import type {
  AnalysisStatus,
  PreviewMove,
  SolutionLine
} from '@/lib/engines/core/types';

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
type RestoredBase = Fields & {
  status: AnalysisStatus;
  message: string;
  elapsedMs: number;
};

export const isRecord = (value: unknown): value is Fields =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export const isText = (value: unknown, max = MAX_TEXT): value is string =>
  typeof value === 'string' && value.length <= max;

export const isFiniteNumber = (value: unknown): value is number =>
  Number.isFinite(value);

const isRestorableStatus = (value: unknown): value is AnalysisStatus =>
  typeof value === 'string' && STATUSES.has(value);

const isSquare = (value: unknown) =>
  Number.isInteger(value) && Number(value) >= -1 && Number(value) < 64;

function isBoard(value: unknown): boolean {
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

function isVariation(
  value: unknown
): value is SolutionLine['variations'][number] {
  return (
    isRecord(value) &&
    Number.isInteger(value.id) &&
    isText(value.text, 4096) &&
    Array.isArray(value.moves) &&
    value.moves.every(isPreviewMove)
  );
}

export function isSolutionLine(value: unknown): value is SolutionLine {
  return (
    isRecord(value) &&
    Number.isInteger(value.id) &&
    isText(value.key, 512) &&
    (value.score === undefined || isText(value.score, 64)) &&
    Array.isArray(value.moves) &&
    value.moves.every(isPreviewMove) &&
    Array.isArray(value.variations) &&
    value.variations.every(isVariation)
  );
}

export function restoredBase(value: unknown): RestoredBase | null {
  if (!isRecord(value)) return null;
  const { status, message, elapsedMs } = value;
  return isRestorableStatus(status) &&
    isText(message, 4096) &&
    isFiniteNumber(elapsedMs)
    ? { ...value, status, message, elapsedMs }
    : null;
}
