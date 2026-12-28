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
  const at = (y % PATTERN_PERIOD) * PATTERN_PERIOD + (x % PATTERN_PERIOD);
  return invertedMasks[at] ?? 0;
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
  return Array.from({ length: MASK_COUNT }, (_, mask) => {
    let total = 0;
    for (let plane = 1 << mask; plane <= ALL_MASKS; plane++)
      if (((plane >> mask) & 1) === 1) total += countsByPlane[plane] ?? 0;
    return total;
  });
}

export function maskPenalties(planes: Uint8Array, size: number): number[] {
  const dark = new Uint32Array(ALL_MASKS + 1);
  const penalties = new Uint32Array(ALL_MASKS + 1);
  const planeAt = (at: number) => planes[at] ?? 0;
  const add = (counts: Uint32Array, plane: number, amount: number) => {
    counts[plane] = (counts[plane] ?? 0) + amount;
  };

  const scanLine = (start: number, stride: number) => {
    let previous = planeAt(start);
    let same1 = 0;
    let same2 = 0;
    let same3 = 0;
    let previousRun = 0;
    for (let i = 1, at = start + stride; i < size; i++, at += stride) {
      const plane = planeAt(at);
      const same = ~(plane ^ previous) & ALL_MASKS;
      const run = same & same1 & same2 & same3;
      if (run !== 0) {
        add(penalties, run, RUN_PENALTY);
        add(penalties, run & ~previousRun, RUN_START_PENALTY);
      }
      previous = plane;
      previousRun = run;
      same3 = same2;
      same2 = same1;
      same1 = same;
      if (i < 6) continue;
      const finder =
        plane &
        ~planeAt(at - stride) &
        planeAt(at - stride * 2) &
        planeAt(at - stride * 3) &
        planeAt(at - stride * 4) &
        ~planeAt(at - stride * 5) &
        planeAt(at - stride * 6);
      if (finder === 0) continue;
      if (i >= 10)
        add(
          penalties,
          finder & lightFrom(at - stride * 10, stride),
          FINDER_PENALTY
        );
      if (i + 4 < size)
        add(penalties, finder & lightFrom(at + stride, stride), FINDER_PENALTY);
    }
  };

  const lightFrom = (at: number, stride: number) =>
    ~(
      planeAt(at) |
      planeAt(at + stride) |
      planeAt(at + stride * 2) |
      planeAt(at + stride * 3)
    );

  for (let i = 0; i < size; i++) {
    scanLine(i * size, 1);
    scanLine(i, size);
  }
  for (let y = 0, at = 0; y < size; y++)
    for (let x = 0; x < size; x++, at++) {
      const plane = planeAt(at);
      add(dark, plane, 1);
      if (x === 0 || y === 0) continue;
      const left = planeAt(at - 1);
      const above = planeAt(at - size);
      const corner = planeAt(at - size - 1);
      add(
        penalties,
        (plane & left & above & corner) |
          (~(plane | left | above | corner) & ALL_MASKS),
        SQUARE_PENALTY
      );
    }

  const total = size * size;
  const darkTotals = totals(dark);
  return totals(penalties).map((penalty, mask) => {
    const imbalance = Math.abs((darkTotals[mask] ?? 0) * 20 - total * 10);
    return penalty + Math.floor(imbalance / total) * BALANCE_PENALTY;
  });
}
