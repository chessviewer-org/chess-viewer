export const ALL_MASKS = 0xff;
const MASK_COUNT = 8;
const PATTERN_PERIOD = 12;
const RUN_PENALTY = 1;
const RUN_START_PENALTY = 2;
const SQUARE_PENALTY = 3;
const FINDER_PENALTY = 40;
const BALANCE_PENALTY = 10;

const invertedMasks = Uint8Array.from(
  { length: PATTERN_PERIOD * PATTERN_PERIOD },
  (_, at) => {
    const x = at % PATTERN_PERIOD;
    const y = Math.floor(at / PATTERN_PERIOD);
    const product = x * y;
    return [
      (x + y) % 2 === 0,
      y % 2 === 0,
      x % 3 === 0,
      (x + y) % 3 === 0,
      (Math.floor(x / 3) + (y >> 1)) % 2 === 0,
      product % 6 === 0,
      product % 6 < 3,
      (x + y + (product % 3)) % 2 === 0
    ].reduce((masks, isInverted, mask) => masks | (+isInverted << mask), 0);
  }
);

export function masksInvertingAt(x: number, y: number): number {
  return invertedMasks[
    (y % PATTERN_PERIOD) * PATTERN_PERIOD + (x % PATTERN_PERIOD)
  ]!;
}

export function planesOf(valueOf: (mask: number) => number): number[] {
  const values = Array.from({ length: MASK_COUNT }, (_, mask) => valueOf(mask));
  return Array.from({ length: 16 }, (_, bit) =>
    values.reduce(
      (plane, value, mask) => plane | (((value >> bit) & 1) << mask),
      0
    )
  );
}

function totals(countsByPlane: Uint32Array): number[] {
  const sums = Array.from({ length: MASK_COUNT }, () => 0);
  countsByPlane.forEach((count, plane) => {
    if (count === 0) return;
    for (let mask = 0; mask < MASK_COUNT; mask++)
      sums[mask]! += ((plane >> mask) & 1) * count;
  });
  return sums;
}

export function maskPenalties(planes: Uint8Array, size: number): number[] {
  const dark = new Uint32Array(ALL_MASKS + 1);
  const penalties = new Uint32Array(ALL_MASKS + 1);

  const scanLine = (start: number, stride: number) => {
    let previous = planes[start]!;
    let same1 = 0;
    let same2 = 0;
    let same3 = 0;
    let previousRun = 0;
    for (let i = 1, at = start + stride; i < size; i++, at += stride) {
      const plane = planes[at]!;
      const same = ~(plane ^ previous) & ALL_MASKS;
      const run = same & same1 & same2 & same3;
      if (run !== 0) {
        penalties[run]! += RUN_PENALTY;
        penalties[run & ~previousRun]! += RUN_START_PENALTY;
      }
      previous = plane;
      previousRun = run;
      same3 = same2;
      same2 = same1;
      same1 = same;
      if (i < 6) continue;
      const finder =
        plane &
        ~planes[at - stride]! &
        planes[at - stride * 2]! &
        planes[at - stride * 3]! &
        planes[at - stride * 4]! &
        ~planes[at - stride * 5]! &
        planes[at - stride * 6]!;
      if (finder === 0) continue;
      if (i >= 10)
        penalties[finder & lightFrom(at - stride * 10, stride)]! +=
          FINDER_PENALTY;
      if (i + 4 < size)
        penalties[finder & lightFrom(at + stride, stride)]! += FINDER_PENALTY;
    }
  };

  const lightFrom = (at: number, stride: number) =>
    ~(
      planes[at]! |
      planes[at + stride]! |
      planes[at + stride * 2]! |
      planes[at + stride * 3]!
    );

  for (let i = 0; i < size; i++) {
    scanLine(i * size, 1);
    scanLine(i, size);
  }
  for (let y = 0, at = 0; y < size; y++)
    for (let x = 0; x < size; x++, at++) {
      const plane = planes[at]!;
      dark[plane]!++;
      if (x === 0 || y === 0) continue;
      const left = planes[at - 1]!;
      const above = planes[at - size]!;
      const corner = planes[at - size - 1]!;
      penalties[
        (plane & left & above & corner) |
          (~(plane | left | above | corner) & ALL_MASKS)
      ]! += SQUARE_PENALTY;
    }

  const total = size * size;
  const darkTotals = totals(dark);
  return totals(penalties).map((penalty, mask) => {
    const imbalance = Math.abs(darkTotals[mask]! * 20 - total * 10);
    return penalty + Math.floor(imbalance / total) * BALANCE_PENALTY;
  });
}
