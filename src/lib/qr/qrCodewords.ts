import type { QrVersion } from './qrVersion';
import { errorCorrection } from './reedSolomon';

const BYTE_MODE = 0b0100;
const PADDING = 0xec;
const ALTERNATE_PADDING = 0x11;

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
    codewords[i] = (i - content.length) % 2 === 0 ? PADDING : ALTERNATE_PADDING;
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
    part.forEach((codeword, i) => {
      const skipped = i === shortLength ? shortBlocks : 0;
      codewords[i * blocks + block - skipped] = codeword;
    });
    errorCorrection(part, correctionLength).forEach((codeword, i) => {
      codewords[dataLength + i * blocks + block] = codeword;
    });
    start = end;
  }
  return codewords;
}
