import { packBody } from './zipBody';
import { type ZipField, zipRecord, zipTimestamp } from './zipRecord';

export interface ZipEntry {
  path: string;
  blob: Blob;
}

const FILE_SIGNATURE = 0x04034b50;
const LISTING_SIGNATURE = 0x02014b50;
const END_SIGNATURE = 0x06054b50;
const VERSION = 20;
const UTF8_NAMES = 0x0800;
const MAX_UINT16 = 0xffff;
const MAX_UINT32 = 0xffffffff;
const BATCH_SIZE = 4;

async function packEntry({ path, blob }: ZipEntry, modified: ZipField[]) {
  const name = new TextEncoder().encode(path);
  if (name.length > MAX_UINT16) throw new RangeError('File name is too long');
  const { method, checksum, body } = await packBody(blob);
  const description: ZipField[] = [
    [VERSION, 2],
    [UTF8_NAMES, 2],
    [method, 2],
    ...modified,
    [checksum, 4],
    [body.size, 4],
    [blob.size, 4],
    [name.length, 2],
    [0, 2]
  ];
  return { name, body, description };
}

export async function zipFiles(entries: readonly ZipEntry[]): Promise<Blob> {
  if (entries.length >= MAX_UINT16) throw new RangeError('Too many files');
  const modified = zipTimestamp(new Date());
  const files: BlobPart[] = [];
  const listings: BlobPart[] = [];
  let filesSize = 0;
  let listingsSize = 0;

  for (let start = 0; start < entries.length; start += BATCH_SIZE) {
    const batch = entries.slice(start, start + BATCH_SIZE);
    const packed = await Promise.all(
      batch.map((entry) => packEntry(entry, modified))
    );
    for (const { name, body, description } of packed) {
      const header = zipRecord([[FILE_SIGNATURE, 4], ...description]);
      const listing = zipRecord([
        [LISTING_SIGNATURE, 4],
        [VERSION, 2],
        ...description,
        [0, 2],
        [0, 2],
        [0, 2],
        [0, 4],
        [filesSize, 4]
      ]);
      files.push(header, name, body);
      listings.push(listing, name);
      filesSize += header.length + name.length + body.size;
      listingsSize += listing.length + name.length;
      if (filesSize + listingsSize >= MAX_UINT32)
        throw new RangeError('The archive is too large');
    }
  }

  const end = zipRecord([
    [END_SIGNATURE, 4],
    [0, 2],
    [0, 2],
    [entries.length, 2],
    [entries.length, 2],
    [listingsSize, 4],
    [filesSize, 4],
    [0, 2]
  ]);
  return new Blob([...files, ...listings, end], { type: 'application/zip' });
}
