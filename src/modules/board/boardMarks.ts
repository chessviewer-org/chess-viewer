import type { Square } from '@/lib/engines/core/arrows';
import { isRecord } from '@/lib/utils/json';

export const BRUSHES = ['green', 'red', 'blue', 'yellow'] as const;

export type Brush = (typeof BRUSHES)[number];

export interface Shape {
  from: Square;
  to: Square;
  brush: Brush;
  pinned?: true;
}

export interface Highlight {
  square: Square;
  brush: Brush;
}

export interface BoardMarks {
  shapes: readonly Shape[];
  highlights: readonly Highlight[];
}

type Point = readonly [x: number, y: number];

export const NO_MARKS: BoardMarks = { shapes: [], highlights: [] };
export const DRAWN_WIDTH = 0.15;
export const RING_RADIUS = 0.45;
export const RING_WIDTH = 0.07;

const MARK = new RegExp(
  `(?<!\\S)([a-h][1-8])([a-h][1-8])?=(${BRUSHES.join('|')})(?!\\S)`,
  'g'
);
const HEAD_LENGTH = 0.32;
const HEAD_HALF_WIDTH = 0.2;
const TAIL_GAP = 0.12;

export const sameSquare = (a: Square, b: Square) =>
  a[0] === b[0] && a[1] === b[1];

export const hasMarks = ({ shapes, highlights }: BoardMarks) =>
  shapes.length > 0 || highlights.length > 0;

export function squareCentre([row, col]: Square, flipped: boolean): Point {
  return [(flipped ? 7 - col : col) + 0.5, (flipped ? 7 - row : row) + 0.5];
}

export function arrowGeometry(from: Square, to: Square, flipped: boolean) {
  const [x1, y1] = squareCentre(from, flipped);
  const [x2, y2] = squareCentre(to, flipped);
  const length = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / length;
  const uy = (y2 - y1) / length;
  const beside = ([x, y]: Point, distance: number): Point => [
    x - uy * distance,
    y + ux * distance
  ];
  const tail: Point = [x1 + ux * TAIL_GAP, y1 + uy * TAIL_GAP];
  const base: Point = [x2 - ux * HEAD_LENGTH, y2 - uy * HEAD_LENGTH];
  const head: Point[] = [
    [x2, y2],
    beside(base, HEAD_HALF_WIDTH),
    beside(base, -HEAD_HALF_WIDTH)
  ];
  return { tail, base, head, beside };
}

export function arrowOutline(
  from: Square,
  to: Square,
  flipped: boolean
): Point[] {
  const { tail, base, head, beside } = arrowGeometry(from, to, flipped);
  const half = DRAWN_WIDTH / 2;
  const [tip, left, right] = head as [Point, Point, Point];
  return [
    tip,
    left,
    beside(base, half),
    beside(tail, half),
    beside(tail, -half),
    beside(base, -half),
    right
  ];
}

const isSquare = (value: unknown): value is Square =>
  Array.isArray(value) &&
  value.length === 2 &&
  value.every((index) => Number.isInteger(index) && index >= 0 && index <= 7);

const isBrush = (value: unknown): value is Brush =>
  BRUSHES.some((brush) => brush === value);

export function isBoardMarks(value: unknown): value is BoardMarks {
  if (!isRecord(value)) return false;
  const { shapes, highlights } = value;
  return (
    Array.isArray(shapes) &&
    Array.isArray(highlights) &&
    shapes.every(
      (shape) =>
        isRecord(shape) &&
        isSquare(shape['from']) &&
        isSquare(shape['to']) &&
        isBrush(shape['brush'])
    ) &&
    highlights.every(
      (highlight) =>
        isRecord(highlight) &&
        isSquare(highlight['square']) &&
        isBrush(highlight['brush'])
    )
  );
}

const squareName = ([row, col]: Square) =>
  `${String.fromCharCode(97 + col)}${8 - row}`;

const squareOf = (name: string): Square => [
  8 - Number(name.charAt(1)),
  name.charCodeAt(0) - 97
];

export const marksText = ({ shapes, highlights }: BoardMarks): string =>
  [
    ...highlights.map(({ square, brush }) => `${squareName(square)}=${brush}`),
    ...shapes.map(
      ({ from, to, brush }) => `${squareName(from)}${squareName(to)}=${brush}`
    )
  ].join(' ');

export function parseMarks(text: string): BoardMarks {
  const marks = [...text.matchAll(MARK)].map(
    ([, from = '', to = '', brush = '']) => ({
      from: squareOf(from),
      to: to ? squareOf(to) : null,
      brush: brush as Brush
    })
  );
  return {
    highlights: marks.flatMap(({ from, to, brush }) =>
      to ? [] : [{ square: from, brush }]
    ),
    shapes: marks.flatMap(({ from, to, brush }) =>
      to && !sameSquare(from, to) ? [{ from, to, brush, pinned: true }] : []
    )
  };
}
