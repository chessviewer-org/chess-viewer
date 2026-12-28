import { ALL_MASKS, maskPenalties, masksInvertingAt, planesOf } from './qrMask';
import type { QrVersion } from './qrVersion';

const FORMAT_POLYNOMIAL = 0x537;
const FORMAT_MASK = 0x5412;
const VERSION_POLYNOMIAL = 0x1f25;
const FINDER_RINGS = 0b01011;
const ALIGNMENT_RINGS = 0b101;

export interface QrGrid {
  size: number;
  modules: Uint8Array;
}

function withCheckBits(value: number, polynomial: number, length: number) {
  let remainder = value;
  for (let i = 0; i < length; i++)
    remainder = (remainder << 1) ^ ((remainder >> (length - 1)) * polynomial);
  return (value << length) | remainder;
}

const planeAt = (value: number, index: number) =>
  ((value >> index) & 1) * ALL_MASKS;

export function drawPlanes(
  { version, size, alignment }: QrVersion,
  codewords: Uint8Array
): Uint8Array {
  const planes = new Uint8Array(size * size);
  const isFixed = new Uint8Array(size * size);

  const set = (x: number, y: number, plane: number) => {
    planes[y * size + x] = plane;
    isFixed[y * size + x] = 1;
  };

  const drawRings = (
    centreX: number,
    centreY: number,
    radius: number,
    darkRings: number
  ) => {
    for (let dy = -radius; dy <= radius; dy++)
      for (let dx = -radius; dx <= radius; dx++) {
        const x = centreX + dx;
        const y = centreY + dy;
        if (x >= 0 && x < size && y >= 0 && y < size)
          set(x, y, planeAt(darkRings, Math.max(Math.abs(dx), Math.abs(dy))));
      }
  };

  const drawPatterns = () => {
    const last = size - 7;
    for (let i = 0; i < size; i++) {
      set(6, i, planeAt(~i, 0));
      set(i, 6, planeAt(~i, 0));
    }
    drawRings(3, 3, 4, FINDER_RINGS);
    drawRings(size - 4, 3, 4, FINDER_RINGS);
    drawRings(3, size - 4, 4, FINDER_RINGS);
    for (const x of alignment)
      for (const y of alignment)
        if (x + y !== 12 && Math.abs(x - y) !== last - 6)
          drawRings(x, y, 2, ALIGNMENT_RINGS);
  };

  const drawFormat = () => {
    planesOf(
      (mask) => withCheckBits(mask, FORMAT_POLYNOMIAL, 10) ^ FORMAT_MASK
    ).forEach((plane, i) => {
      if (i < 8) {
        set(8, i < 6 ? i : i + 1, plane);
        set(size - 1 - i, 8, plane);
      } else if (i < 15) {
        set(i === 8 ? 7 : 14 - i, 8, plane);
        set(8, size - 15 + i, plane);
      }
    });
    set(8, size - 8, ALL_MASKS);
  };

  const drawVersion = () => {
    const bits = withCheckBits(version, VERSION_POLYNOMIAL, 12);
    for (let i = 0; i < 18; i++) {
      const near = Math.floor(i / 3);
      const far = size - 11 + (i % 3);
      set(near, far, planeAt(bits, i));
      set(far, near, planeAt(bits, i));
    }
  };

  const drawCodewords = () => {
    let index = 0;
    for (let right = size - 1; right > 0; right -= 2) {
      if (right === 6) right = 5;
      const isUpward = ((right + 1) & 2) === 0;
      for (let step = 0; step < size; step++) {
        const y = isUpward ? size - 1 - step : step;
        for (let x = right; x >= right - 1; x--) {
          const at = y * size + x;
          if (isFixed[at] === 1) continue;
          planes[at] =
            planeAt(codewords[index >> 3] ?? 0, ~index & 7) ^
            masksInvertingAt(x, y);
          index++;
        }
      }
    }
  };

  drawPatterns();
  drawFormat();
  if (version >= 7) drawVersion();
  drawCodewords();
  return planes;
}

export function drawGrid(version: QrVersion, codewords: Uint8Array): QrGrid {
  const { size } = version;
  const planes = drawPlanes(version, codewords);
  const penalties = maskPenalties(planes, size);
  const mask = penalties.indexOf(Math.min(...penalties));
  return { size, modules: planes.map((plane) => (plane >> mask) & 1) };
}
