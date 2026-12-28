import type { QrVersion } from './qrVersion';
import { errorCorrection } from './reedSolomon';

const BYTE_MODE = 0b0100;
const PADDING = [0xec, 0x11] as const;

function dataCodewords(
  bytes: Uint8Array,
  { dataLength, countBits }: QrVersion
): Uint8Array {
  const count = bytes.length;
  const header = countBits === 8 ? [count] : [count >> 8, count & 0xff];
  const content = [...header, ...bytes, 0];
  const codewords = new Uint8Array(dataLength);
  let high = BYTE_MODE;
  content.forEach((byte, i) => {
    codewords[i] = (high << 4) | (byte >> 4);
    high = byte & 0xf;
  });
  for (let i = content.length; i < dataLength; i++)
    codewords[i] = PADDING[(i - content.length) & 1]!;
  return codewords;
}

export function qrCodewords(bytes: Uint8Array, version: QrVersion): Uint8Array {
  const { blocks, correctionLength, dataLength } = version;
  const data = dataCodewords(bytes, version);
  const shortLength = Math.floor(dataLength / blocks);
  const shortBlocks = blocks - (dataLength % blocks);
  const codewords = new Uint8Array(dataLength + blocks * correctionLength);
  let start = 0;
  for (let block = 0; block < blocks; block++) {
    const isLong = block >= shortBlocks;
    const end = start + shortLength + (isLong ? 1 : 0);
    const part = data.subarray(start, end);
    for (let i = 0; i < shortLength; i++)
      codewords[i * blocks + block] = part[i]!;
    if (isLong)
      codewords[shortLength * blocks + block - shortBlocks] =
        part[shortLength]!;
    errorCorrection(part, correctionLength).forEach((codeword, i) => {
      codewords[dataLength + i * blocks + block] = codeword;
    });
    start = end;
  }
  return codewords;
}
