const POLYNOMIAL = 0xedb88320;
const SLICES = 8;

const tables = new Int32Array(256 * SLICES);
const tableAt = (index: number) => tables[index] ?? 0;

for (let i = 0; i < tables.length; i++) {
  let value = i < 256 ? i : tableAt(i - 256);
  if (i < 256)
    for (let bit = 0; bit < 8; bit++)
      value = (value >>> 1) ^ ((value & 1) * POLYNOMIAL);
  else value = (value >>> 8) ^ tableAt(value & 0xff);
  tables[i] = value;
}

export function crc32(data: ArrayBuffer): number {
  const words = new Int32Array(data, 0, data.byteLength >> 2);
  const lastPair = words.length - 1;
  let checksum = -1;
  let i = 0;
  for (; i < lastPair; i += 2) {
    const low = (words[i] ?? 0) ^ checksum;
    const high = words[i + 1] ?? 0;
    checksum =
      tableAt(1792 + (low & 0xff)) ^
      tableAt(1536 + ((low >>> 8) & 0xff)) ^
      tableAt(1280 + ((low >>> 16) & 0xff)) ^
      tableAt(1024 + (low >>> 24)) ^
      tableAt(768 + (high & 0xff)) ^
      tableAt(512 + ((high >>> 8) & 0xff)) ^
      tableAt(256 + ((high >>> 16) & 0xff)) ^
      tableAt(high >>> 24);
  }
  for (const byte of new Uint8Array(data, i * 4))
    checksum = (checksum >>> 8) ^ tableAt((checksum ^ byte) & 0xff);
  return ~checksum >>> 0;
}
