import { qrCodewords } from './qrCodewords';
import { drawGrid, type QrGrid } from './qrGrid';
import { smallestVersion } from './qrVersion';

export const QUIET_ZONE = 4;

export function qrGrid(text: string): QrGrid {
  const bytes = new TextEncoder().encode(text);
  const version = smallestVersion(bytes.length);
  return drawGrid(version, qrCodewords(bytes, version));
}

export function qrPath({ size, modules }: QrGrid): string {
  let path = '';
  for (let y = 0, at = 0; y < size; y++) {
    path += `M0 ${y}`;
    for (let x = 0, drawn = 0; x < size; x++, at++) {
      if (modules[at] === 0) continue;
      const start = x;
      while (x + 1 < size && modules[at + 1] === 1) {
        x++;
        at++;
      }
      path += `m${start - drawn} 0h${x + 1 - start}`;
      drawn = x + 1;
    }
  }
  return path;
}
