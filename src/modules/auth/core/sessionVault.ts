import { isRecord, safeJSONParse } from '@chessviewer-org/chess-viewer';

import { hasObjectStorage, withObjectStore } from '@/lib/platform/objectStore';

const DATABASE = 'chessviewer-auth';
const STORE = 'keys';
const KEY_ID = 'session';
const ALGORITHM = 'AES-GCM';
const KEY_BITS = 256;
const IV_BYTES = 12;

interface SealedValue {
  iv: string;
  data: string;
}

const toBase64 = (bytes: Uint8Array) =>
  btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));

const fromBase64 = (text: string) =>
  Uint8Array.from(atob(text), (char) => char.charCodeAt(0));

function parseSealed(raw: string | null): SealedValue | null {
  const value = safeJSONParse<unknown>(raw, null);
  if (!isRecord(value)) return null;
  const { iv, data } = value;
  return typeof iv === 'string' && typeof data === 'string'
    ? { iv, data }
    : null;
}

export function isSealed(raw: string | null): boolean {
  return parseSealed(raw) !== null;
}

function canSeal(): boolean {
  return hasObjectStorage() && globalThis.crypto?.subtle !== undefined;
}

async function readKey(): Promise<CryptoKey | null> {
  const row: unknown = await withObjectStore(
    DATABASE,
    STORE,
    'readonly',
    (keys) => keys.get(KEY_ID)
  );
  return isRecord(row) && row['key'] instanceof CryptoKey ? row['key'] : null;
}

async function createKey(): Promise<CryptoKey | null> {
  const key = await crypto.subtle.generateKey(
    { name: ALGORITHM, length: KEY_BITS },
    false,
    ['encrypt', 'decrypt']
  );
  await withObjectStore(DATABASE, STORE, 'readwrite', (keys) => {
    const existing = keys.get(KEY_ID);
    existing.onsuccess = () => {
      if (existing.result === undefined) keys.put({ id: KEY_ID, key });
    };
    return keys.get(KEY_ID);
  });
  return readKey();
}

export async function seal(text: string): Promise<string | null> {
  if (!canSeal()) return null;
  const key = (await readKey()) ?? (await createKey());
  if (!key) return null;
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const data = await crypto.subtle.encrypt(
    { name: ALGORITHM, iv },
    key,
    new TextEncoder().encode(text)
  );
  return JSON.stringify({
    iv: toBase64(iv),
    data: toBase64(new Uint8Array(data))
  });
}

export async function unseal(raw: string | null): Promise<string | null> {
  const sealed = parseSealed(raw);
  if (!sealed || !canSeal()) return null;
  const key = await readKey();
  if (!key) return null;
  try {
    const text = await crypto.subtle.decrypt(
      { name: ALGORITHM, iv: fromBase64(sealed.iv) },
      key,
      fromBase64(sealed.data)
    );
    return new TextDecoder().decode(text);
  } catch {
    return null;
  }
}
