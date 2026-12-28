const CORRECTION_PER_BLOCK = [
  10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26,
  26, 26
];
const LARGE_CORRECTION_PER_BLOCK = 28;
const BLOCKS = [
  1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18,
  20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49
];

export interface QrVersion {
  version: number;
  size: number;
  blocks: number;
  correctionLength: number;
  dataLength: number;
  countBits: number;
  alignment: number[];
}

function alignmentCentres(version: number, size: number): number[] {
  if (version === 1) return [];
  const count = Math.floor(version / 7) + 2;
  const step = Math.floor((version * 8 + count * 3 + 5) / (count * 4 - 4)) * 2;
  const last = size - 7;
  return [
    6,
    ...Array.from({ length: count - 1 }, (_, i) => last - i * step).reverse()
  ];
}

function totalCodewords(version: number, alignmentCount: number): number {
  let modules = (16 * version + 128) * version + 64;
  if (alignmentCount > 0)
    modules -= (25 * alignmentCount - 10) * alignmentCount - 55;
  if (version >= 7) modules -= 36;
  return Math.floor(modules / 8);
}

function describeVersion(version: number, blocks: number): QrVersion {
  const size = version * 4 + 17;
  const alignment = alignmentCentres(version, size);
  const correctionLength =
    CORRECTION_PER_BLOCK[version - 1] ?? LARGE_CORRECTION_PER_BLOCK;
  return {
    version,
    size,
    blocks,
    correctionLength,
    dataLength:
      totalCodewords(version, alignment.length) - blocks * correctionLength,
    countBits: version < 10 ? 8 : 16,
    alignment
  };
}

export function smallestVersion(byteLength: number): QrVersion {
  for (const [index, blocks] of BLOCKS.entries()) {
    const candidate = describeVersion(index + 1, blocks);
    const neededBits = 4 + candidate.countBits + byteLength * 8;
    if (neededBits <= candidate.dataLength * 8) return candidate;
  }
  throw new RangeError(`${byteLength} bytes do not fit in a QR code`);
}
