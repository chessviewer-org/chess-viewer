import assert from 'node:assert/strict';
import { crc32, inflateRawSync } from 'node:zlib';

export interface ZippedFile {
  method: number;
  modified: string;
  content: Buffer;
}

const END_LENGTH = 22;
const pad = (value: number) => String(value).padStart(2, '0');

function readDate(day: number, time: number): string {
  const date = [(day >> 9) + 1980, (day >> 5) & 0xf, day & 0x1f].map(pad);
  const clock = [time >> 11, (time >> 5) & 0x3f, (time & 0x1f) * 2].map(pad);
  return `${date.join('-')} ${clock.join(':')}`;
}

export function readZip(archive: Uint8Array): Record<string, ZippedFile> {
  const zip = Buffer.from(archive);
  const end = zip.length - END_LENGTH;
  assert.equal(zip.readUInt32LE(end), 0x06054b50);
  const count = zip.readUInt16LE(end + 8);
  assert.equal(zip.readUInt16LE(end + 10), count);
  assert.equal(zip.readUInt32LE(end + 4), 0);
  assert.equal(zip.readUInt16LE(end + 20), 0);
  const files: Record<string, ZippedFile> = {};
  let listing = zip.readUInt32LE(end + 16);
  assert.equal(listing + zip.readUInt32LE(end + 12), end);
  let expectedOffset = 0;
  for (let i = 0; i < count; i++) {
    assert.equal(zip.readUInt32LE(listing), 0x02014b50);
    assert.equal(zip.readUInt32LE(listing + 4), 0x00140014);
    assert.deepEqual(
      zip.subarray(listing + 30, listing + 42),
      Buffer.alloc(12)
    );
    const offset = zip.readUInt32LE(listing + 42);
    assert.equal(offset, expectedOffset);
    assert.equal(zip.readUInt32LE(offset), 0x04034b50);
    assert.deepEqual(
      zip.subarray(offset + 4, offset + 30),
      zip.subarray(listing + 6, listing + 32)
    );
    assert.equal(zip.readUInt16LE(offset + 6), 0x0800);
    const method = zip.readUInt16LE(offset + 8);
    const packedSize = zip.readUInt32LE(offset + 18);
    const nameLength = zip.readUInt16LE(offset + 26);
    const body = offset + 30 + nameLength;
    const name = zip.toString('utf8', offset + 30, body);
    assert.equal(
      zip.toString('utf8', listing + 46, listing + 46 + nameLength),
      name
    );
    const packed = zip.subarray(body, body + packedSize);
    const content = method === 8 ? inflateRawSync(packed) : packed;
    assert.equal(content.length, zip.readUInt32LE(offset + 22));
    assert.equal(crc32(content), zip.readUInt32LE(offset + 14));
    files[name] = {
      method,
      modified: readDate(
        zip.readUInt16LE(offset + 12),
        zip.readUInt16LE(offset + 10)
      ),
      content
    };
    expectedOffset = body + packedSize;
    listing += 46 + nameLength;
  }
  assert.equal(expectedOffset, zip.readUInt32LE(end + 16));
  assert.equal(listing, end);
  return files;
}
