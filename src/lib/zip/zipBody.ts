import { crc32 } from './crc32';

const STORED = 0;
const DEFLATED = 8;
const GZIP_HEADER = 10;
const GZIP_TRAILER = 8;

interface ZipBody {
  method: number;
  checksum: number;
  body: Blob;
}

async function store(blob: Blob): Promise<ZipBody> {
  const checksum = crc32(await blob.arrayBuffer());
  return { method: STORED, checksum, body: blob };
}

async function compress(blob: Blob): Promise<ZipBody> {
  const gzip = blob.stream().pipeThrough(new CompressionStream('gzip'));
  const packed = await new Response(gzip).blob();
  const end = packed.size - GZIP_TRAILER;
  const trailer = new DataView(await packed.slice(end).arrayBuffer());
  return {
    method: DEFLATED,
    checksum: trailer.getUint32(0, true),
    body: packed.slice(GZIP_HEADER, end)
  };
}

export function packBody(blob: Blob): Promise<ZipBody> {
  const isCompressible =
    blob.type.startsWith('image/svg') &&
    typeof CompressionStream !== 'undefined';
  return isCompressible ? compress(blob) : store(blob);
}
