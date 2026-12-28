import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { crc32 as referenceCrc32 } from 'node:zlib';

import { crc32 } from '@/lib/zip/crc32';
import { type ZipEntry, zipFiles } from '@/lib/zip/zipFiles';

import { bytesOf } from '@tests/support/appDataFixtures';
import { restoreStubs, stubGlobal } from '@tests/support/globals';
import { readZip } from '@tests/support/readZip';

const SVG = `<svg>${'<path d="M0 0h1"/>'.repeat(200)}</svg>`;

const entry = (path: string, content: BlobPart, type = ''): ZipEntry => ({
  path,
  blob: new Blob([content], { type })
});
const archive = async (entries: ZipEntry[]) =>
  readZip(await bytesOf(await zipFiles(entries)));
const pseudoRandomBytes = (length: number) => {
  let seed = length + 1;
  return Uint8Array.from({ length }, () => {
    seed = (seed * 48_271) % 0x7fffffff;
    return seed & 0xff;
  });
};

afterEach(restoreStubs);

describe('crc32', () => {
  test('matches the published check value', () => {
    const bytes = new TextEncoder().encode('123456789');
    assert.equal(crc32(bytes.buffer), 0xcbf43926);
    assert.equal(crc32(new ArrayBuffer(0)), 0);
  });

  test('is exact for every length around its eight byte step', () => {
    for (let length = 0; length <= 41; length++) {
      const bytes = pseudoRandomBytes(length);
      assert.equal(crc32(bytes.buffer), referenceCrc32(bytes), `${length}`);
    }
    const large = pseudoRandomBytes(100_003);
    assert.equal(crc32(large.buffer), referenceCrc32(large));
  });
});

describe('zipFiles', () => {
  test('keeps names, order, bytes and time for more files than one batch', async (t) => {
    t.mock.timers.enable({
      apis: ['Date'],
      now: new Date(2026, 11, 28, 21, 37, 45)
    });
    const names = Array.from({ length: 19 }, (_, i) => `Mövqe ♞/${19 - i}.png`);
    const files = await archive(
      names.map((name, i) => entry(name, pseudoRandomBytes(i * 7), 'image/png'))
    );
    assert.deepEqual(Object.keys(files), names);
    names.forEach((name, i) => {
      assert.deepEqual(files[name], {
        method: 0,
        modified: '2026-12-28 21:37:44',
        content: Buffer.from(pseudoRandomBytes(i * 7))
      });
    });
  });

  test('deflates only SVG', async () => {
    const files = await archive([
      entry('a.svg', SVG, 'image/svg+xml'),
      entry('b.png', SVG, 'image/png'),
      entry('c.jpg', SVG, 'image/jpeg'),
      entry('d', SVG)
    ]);
    assert.deepEqual(
      Object.values(files).map(({ method }) => method),
      [8, 0, 0, 0]
    );
    for (const { content } of Object.values(files))
      assert.equal(content.toString(), SVG);
  });

  test('stores SVG where the browser cannot compress', async () => {
    stubGlobal('CompressionStream', undefined);
    const files = await archive([entry('a.svg', SVG, 'image/svg+xml')]);
    assert.equal(files['a.svg']?.method, 0);
    assert.equal(files['a.svg']?.content.toString(), SVG);
  });

  test('an empty list is a valid empty archive', async () => {
    assert.deepEqual(await archive([]), {});
  });

  test('accepts the longest name and rejects a longer one', async () => {
    const longest = 'x'.repeat(65_535);
    assert.deepEqual(Object.keys(await archive([entry(longest, 'a')])), [
      longest
    ]);
    await assert.rejects(zipFiles([entry(`${longest}x`, 'a')]), {
      name: 'RangeError',
      message: 'File name is too long'
    });
    await assert.rejects(zipFiles([entry('ə'.repeat(32_768), 'a')]), {
      message: 'File name is too long'
    });
  });

  test('rejects what the format cannot address', async () => {
    const small = entry('a', '');
    const many = Array.from({ length: 65_535 }, () => small);
    await assert.rejects(zipFiles(many), {
      name: 'RangeError',
      message: 'Too many files'
    });
    const sized = (size: number) => {
      const { path, blob } = entry('a', 'a');
      Object.defineProperty(blob, 'size', { value: size });
      return zipFiles([{ path, blob }]);
    };
    const headers = 30 + 46 + 2;
    await assert.rejects(sized(0xffffffff - headers), {
      name: 'RangeError',
      message: 'The archive is too large'
    });
    assert.equal(
      (await sized(0xffffffff - headers - 1)).type,
      'application/zip'
    );
  });
});
