import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, test } from 'node:test';

import { qrGrid, qrPath } from '@/lib/qr/qrCode';
import { qrCodewords } from '@/lib/qr/qrCodewords';
import { drawPlanes, type QrGrid } from '@/lib/qr/qrGrid';
import { maskPenalties } from '@/lib/qr/qrMask';
import { smallestVersion } from '@/lib/qr/qrVersion';
import { errorCorrection } from '@/lib/qr/reedSolomon';

const LARGEST_TEXTS = [
  [14, '3c13efa12a258497'],
  [26, 'abfde87ac2800438'],
  [42, '2738bc7660425a2a'],
  [62, '75e9e60c66d4f96f'],
  [84, 'c3dce7a45e527e78'],
  [106, 'da90809ba63e2ae6'],
  [122, 'e70ecab66bbbcbf3'],
  [152, '81d3106835c6fbb3'],
  [180, 'c0ec031e3148bf3b'],
  [213, 'a38f8e77cb5be959'],
  [251, '17d941a4f1517e5e'],
  [287, '84b7b6310fb4f33d'],
  [331, 'f7d4fa2e14660dc6'],
  [362, 'e3f8732e692730bc'],
  [412, 'ac01a80af818d70e'],
  [450, '6dd36a07f9362559'],
  [504, 'c6d4a9564fd364f0'],
  [560, '8b2b8157fe6c9b6c'],
  [624, '7272f24b1c80b17a'],
  [666, 'c036c2c27ffdb2e9'],
  [711, '4c7206902b0e0536'],
  [779, 'cd482d8393d551be'],
  [857, 'ec958166078f5939'],
  [911, '82695d86bbc158a8'],
  [997, 'c4d34f44f75f227e'],
  [1059, '4b4f8486d9aa00b0'],
  [1125, '5e1a033e8777bc5c'],
  [1190, 'fddb03edcf2f5612'],
  [1264, '474acd4ee69cadaa'],
  [1370, '98600bf82d715777'],
  [1452, 'ffb633dd491a6ff9'],
  [1538, '9b6b91b95f5736cd'],
  [1628, 'c66943d942d71cb0'],
  [1722, '2201b33275b1a514'],
  [1809, 'f748898e03ee9864'],
  [1911, 'a4e8610aaaedfcbe'],
  [1989, '97ee293630fb119c'],
  [2099, 'b5d0b85aa2779f3d'],
  [2213, '04a43e7dd2b4b9af'],
  [2331, 'a259b26d6a606c89']
] as const;
const PARTLY_FILLED = [
  [1, 1, '11b673341b0fac98'],
  [5, 1, '6fdce388634726ef'],
  [64, 5, 'f751316a0d36ade8'],
  [185, 10, '13d0d5118ba92885'],
  [300, 13, 'b805c2a67d314a07']
] as const;
const MASKS = [0, 1, 2, 3, 4, 5, 6, 7];
const LOGIN_URI =
  'otpauth://totp/ChessViewer:someone%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=ChessViewer';

const textFor = (version: number, length: number) =>
  Array.from({ length }, (_, i) =>
    String.fromCharCode(33 + ((i * 7 + version) % 90))
  ).join('');
const planesFor = (text: string) => {
  const bytes = new TextEncoder().encode(text);
  const version = smallestVersion(bytes.length);
  return {
    size: version.size,
    planes: drawPlanes(version, qrCodewords(bytes, version))
  };
};
const maskedBy = (planes: Uint8Array, mask: number) =>
  planes.map((plane) => (plane >> mask) & 1);

function digestOf(planes: Uint8Array): string {
  const hash = createHash('sha256');
  for (const mask of MASKS) hash.update(maskedBy(planes, mask));
  return hash.digest('hex').slice(0, 16);
}

function referencePenalty(modules: Uint8Array, size: number): number {
  const at = (x: number, y: number) => modules[y * size + x] ?? 0;
  const indexes = Array.from({ length: size }, (_, i) => i);
  const lines = indexes.flatMap((i) => [
    indexes.map((j) => at(j, i)).join(''),
    indexes.map((j) => at(i, j)).join('')
  ]);
  let penalty = 0;
  for (const line of lines) {
    for (const [run] of line.matchAll(/0{5,}|1{5,}/g))
      penalty += run.length - 2;
    penalty += 40 * [...line.matchAll(/(?=10111010000|00001011101)/g)].length;
  }
  for (const y of indexes.slice(1))
    for (const x of indexes.slice(1)) {
      const dark = at(x, y) + at(x - 1, y) + at(x, y - 1) + at(x - 1, y - 1);
      if (dark % 4 === 0) penalty += 3;
    }
  const dark = modules.reduce((sum, module) => sum + module, 0);
  const total = size * size;
  return penalty + 10 * Math.floor(Math.abs((dark * 100) / total - 50) / 5);
}

function paint(path: string, size: number): QrGrid {
  const modules = new Uint8Array(size * size);
  let x = 0;
  let y = 0;
  let length = 0;
  for (const [command, kind, a, b] of path.matchAll(
    /([Mmh])(\d+)(?: (\d+))?/g
  )) {
    length += command.length;
    if (kind === 'M') {
      x = Number(a);
      y = Number(b);
    } else if (kind === 'm') {
      assert.equal(b, '0');
      x += Number(a);
    } else {
      assert.ok(x + Number(a) <= size && y < size);
      modules.fill(1, y * size + x, y * size + x + Number(a));
      x += Number(a);
    }
  }
  assert.equal(length, path.length);
  return { size, modules };
}

describe('QR code', () => {
  test('error correction matches the worked example of the standard', () => {
    const data = Uint8Array.of(
      16,
      32,
      12,
      86,
      97,
      128,
      236,
      17,
      236,
      17,
      236,
      17,
      236,
      17,
      236,
      17
    );
    assert.deepEqual(
      [...errorCorrection(data, 10)],
      [165, 36, 212, 193, 237, 54, 199, 135, 44, 85]
    );
  });

  test('every version and mask equals an independent encoder', () => {
    LARGEST_TEXTS.forEach(([length, digest], index) => {
      const version = index + 1;
      const { size, planes } = planesFor(textFor(version, length));
      assert.equal(size, version * 4 + 17);
      assert.equal(digestOf(planes), digest, `${version}`);
    });
    for (const [length, version, digest] of PARTLY_FILLED) {
      const { size, planes } = planesFor(textFor(length, length));
      assert.equal(size, version * 4 + 17);
      assert.equal(digestOf(planes), digest, `${length}`);
    }
  });

  test('one byte more moves to the next version', () => {
    LARGEST_TEXTS.slice(0, -1).forEach(([length], index) => {
      assert.equal(smallestVersion(length).version, index + 1);
      assert.equal(smallestVersion(length + 1).version, index + 2);
    });
    assert.throws(() => qrGrid('x'.repeat(2332)), {
      name: 'RangeError',
      message: '2332 bytes do not fit in a QR code'
    });
  });

  test('all eight mask scores follow the standard and the lowest wins', () => {
    for (const length of [0, 1, 17, 90, 150, 333]) {
      const text = textFor(length, length);
      const { size, planes } = planesFor(text);
      const expected = MASKS.map((mask) =>
        referencePenalty(maskedBy(planes, mask), size)
      );
      assert.deepEqual(maskPenalties(planes, size), expected);
      const best = expected.indexOf(Math.min(...expected));
      assert.deepEqual(qrGrid(text), {
        size,
        modules: maskedBy(planes, best)
      });
    }
  });

  test('patterns that touch the edges are scored too', () => {
    const size = 21;
    const lines = [
      '101110100001011101000',
      '000010111010101010101',
      '101010101010000101110',
      '000000000010111010000',
      '111111111100001011101',
      '010101010111111111111',
      '101110100000101110100'
    ];
    const rows = Array.from({ length: size }, (_, y) =>
      [...(lines[y % lines.length] ?? '')].map(Number)
    );
    const across = Uint8Array.from(rows.flat());
    const down = across.map(
      (_, i) => rows[i % size]?.[Math.floor(i / size)] ?? 0
    );
    const planes = across.map(
      (module, i) => module * 0x0f + (down[i] ?? 0) * 0xf0
    );
    const expected = MASKS.map((mask) =>
      referencePenalty(mask < 4 ? across : down, size)
    );
    assert.deepEqual(maskPenalties(planes, size), expected);
    const unbalanced = across.map((_, i) => (i % 3 === 0 ? 0xf0 : 0x0f));
    assert.deepEqual(
      maskPenalties(unbalanced, size),
      MASKS.map((mask) => referencePenalty(maskedBy(unbalanced, mask), size))
    );
  });

  test('text is measured in UTF-8 bytes', () => {
    assert.equal(qrGrid('a'.repeat(14)).size, 21);
    assert.equal(qrGrid('ə'.repeat(7)).size, 21);
    assert.equal(qrGrid('ə'.repeat(8)).size, 25);
  });

  test('the path paints exactly the dark modules', () => {
    for (const text of ['', LOGIN_URI, textFor(9, 700)]) {
      const grid = qrGrid(text);
      assert.deepEqual(paint(qrPath(grid), grid.size), grid);
    }
  });
});
