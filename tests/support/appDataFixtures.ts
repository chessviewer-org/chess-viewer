import { afterEach, beforeEach, mock } from 'node:test';

import { type ExportFile } from '@/lib/platform/saveToFolder';
import type { PopeyeKeyword } from '@/lib/popeye/popeyeLanguage';
import type { ActiveHistoryEntry } from '@/lib/types';
import { supabase } from '@/modules/auth/core/Supabase';
import { applyProblem, type ProblemFields } from '@/modules/fairy/problemModel';
import { revise } from '@/modules/history/store/historyRevision';
import {
  rememberLatestCards,
  rememberPersisted
} from '@/modules/history/store/historyUtils';

import { actAsync } from './dom';
import {
  memoryStorage,
  nextTask,
  restoreStubs,
  stubGlobal,
  stubProperty
} from './globals';

import './dataFlowEnv';

export const FEN_A: string = '8/8/8/3k4/8/4K3/3Q4/8 w - - 0 1';

export const FEN_B: string = '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1';

export const FEN_C: string = '7k/5K2/8/8/8/8/6Q1/8 w - - 0 1';

export function card(
  id: number,
  extra: Partial<ActiveHistoryEntry> = {}
): ActiveHistoryEntry {
  return revise({
    id,
    fen: FEN_A,
    createdAt: id,
    lastActiveAt: id,
    source: 'manual',
    isFavorite: false,
    ...extra
  });
}

beforeEach(() => {
  stubGlobal('localStorage', memoryStorage());
});

afterEach(() => {
  mock.restoreAll();
  restoreStubs();
});

interface FakeAnchor {
  href: string;
  download: string;
  rel: string;
  click: () => void;
}

export function downloads() {
  const saved: { name: string; blob: Blob }[] = [];
  const blobs: Blob[] = [];
  const revoked: string[] = [];
  stubProperty(URL, 'createObjectURL', (blob: Blob) => {
    blobs.push(blob);
    return `blob:${blobs.length}`;
  });
  stubProperty(URL, 'revokeObjectURL', (url: string) => {
    revoked.push(url);
  });
  const body = {
    appended: [] as FakeAnchor[],
    appendChild(link: FakeAnchor) {
      this.appended.push(link);
    },
    contains(link: FakeAnchor) {
      return this.appended.includes(link);
    },
    removeChild(link: FakeAnchor) {
      this.appended.splice(this.appended.indexOf(link), 1);
    }
  };
  stubGlobal(
    'document',
    Object.assign(new EventTarget(), {
      body,
      createElement: (): FakeAnchor => ({
        href: '',
        download: '',
        rel: '',
        click() {
          const index = Number(this.href.slice('blob:'.length)) - 1;
          saved.push({ name: this.download, blob: blobs[index] as Blob });
        }
      })
    })
  );
  return { saved, revoked };
}

export const NOW = 1_700_000_000_000;

const DAY = 86_400_000;

export const NINETY_DAYS = 90 * DAY;

export function fresh(
  id: number,
  extra: Partial<ActiveHistoryEntry> = {}
): ActiveHistoryEntry {
  return card(id, {
    createdAt: NOW - 1000 + id,
    lastActiveAt: NOW - 1000 + id,
    ...extra
  });
}

export function storedCards(): ActiveHistoryEntry[] {
  return JSON.parse(
    localStorage.getItem('fen-history') ?? '[]'
  ) as ActiveHistoryEntry[];
}

export function seedStore(cards: ActiveHistoryEntry[]) {
  rememberPersisted(cards);
  rememberLatestCards(cards);
  localStorage.setItem('fen-history', JSON.stringify(cards));
}

export const settle = () => actAsync(nextTask);

interface FetchCall {
  url: string;
  body: Record<string, unknown>;
}

export function stubFetch(
  handler: (call: FetchCall) => Promise<Response> | Response
): FetchCall[] {
  const calls: FetchCall[] = [];
  mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    const call = {
      url,
      body: JSON.parse(String(init.body)) as Record<string, unknown>
    };
    calls.push(call);
    return handler(call);
  });
  return calls;
}

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status });

export const hit = (found: boolean, url: string) => ({ found, url });

export const FUNCTIONS = 'https://test.supabase.co/functions/v1';

export interface TurnstileOptions {
  sitekey: string;
  execution: string;
  appearance: string;
  callback: (token: string) => void;
  'error-callback': () => void;
  'expired-callback': () => void;
}

export const bytesOf = async (blob: Blob) =>
  new Uint8Array(await blob.arrayBuffer());

export const textOf = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

export const exportFile = (
  name: string,
  extension: string,
  content: string,
  type = ''
): ExportFile => ({
  name,
  extension,
  blob: new Blob([content], { type })
});

export function directoryHandle(log: string[], failOn?: string) {
  const written = new Map<string, string>();
  const root = {
    getDirectoryHandle: async (name: string, options: object) => {
      log.push(`dir:${name}:${JSON.stringify(options)}`);
      return {
        getFileHandle: async (file: string, fileOptions: object) => {
          log.push(`file:${file}:${JSON.stringify(fileOptions)}`);
          return {
            createWritable: async () => ({
              write: async (blob: Blob) => {
                if (file === failOn) throw new Error('disk full');
                written.set(file, await blob.text());
              },
              close: async () => {
                log.push(`close:${file}`);
              }
            })
          };
        }
      };
    }
  };
  return { root: root as unknown as FileSystemDirectoryHandle, written };
}

export interface FakeFactor {
  id: string;
  status: string;
  factor_type: string;
  friendly_name?: string;
  created_at?: string;
}

export const GENERIC_MFA_ERROR =
  'Two-factor authentication (2FA) operation failed. Please try again.';

export function mfaBackend(
  options: {
    factors?: FakeFactor[];
    session?: boolean;
    listError?: unknown;
    rpc?: () => Promise<{ data: string[] | null }>;
  } = {}
) {
  const state = { factors: options.factors ?? [] };
  const calls: unknown[][] = [];
  const reply = <T>(name: string, value: T, ...args: unknown[]) => {
    calls.push([name, ...args]);
    return Promise.resolve(value);
  };
  stubProperty(supabase.auth, 'getSession', () =>
    Promise.resolve({
      data: { session: options.session === false ? null : { user: {} } }
    })
  );
  stubProperty(supabase.auth, 'getUser', () =>
    Promise.resolve({ data: { user: { email: 'a@b.c' } } })
  );
  stubProperty(supabase.auth.mfa, 'listFactors', () => {
    calls.push(['list']);
    return Promise.resolve(
      options.listError === undefined
        ? {
            data: {
              all: state.factors,
              totp: state.factors.filter(
                (factor) =>
                  factor.factor_type === 'totp' && factor.status === 'verified'
              )
            },
            error: null
          }
        : { data: null, error: options.listError }
    );
  });
  stubProperty(
    supabase.auth.mfa,
    'unenroll',
    ({ factorId }: { factorId: string }) => {
      state.factors = state.factors.filter(({ id }) => id !== factorId);
      return reply('unenroll', { error: null }, factorId);
    }
  );
  stubProperty(
    supabase.auth.mfa,
    'enroll',
    (params: Record<string, unknown>) => {
      state.factors = [
        ...state.factors,
        { id: 'new', status: 'unverified', factor_type: 'totp' }
      ];
      return reply(
        'enroll',
        {
          data: { type: 'totp', totp: { qr_code: 'qr', secret: 'S' } },
          error: null
        },
        params
      );
    }
  );
  stubProperty(
    supabase.auth.mfa,
    'challenge',
    ({ factorId }: { factorId: string }) =>
      reply(
        'challenge',
        { data: { id: `challenge-${factorId}` }, error: null },
        factorId
      )
  );
  stubProperty(
    supabase.auth.mfa,
    'verify',
    (params: { factorId: string; challengeId: string; code: string }) => {
      calls.push(['verify', params]);
      if (params.code !== '123456')
        return Promise.resolve({ error: { message: 'Invalid TOTP code' } });
      state.factors = state.factors.map((factor) =>
        factor.id === params.factorId
          ? { ...factor, status: 'verified' }
          : factor
      );
      return Promise.resolve({ error: null });
    }
  );
  stubProperty(
    supabase,
    'rpc',
    options.rpc ??
      (() =>
        reply('rpc', { data: ['code-1', 'code-2'] }, 'generate_recovery_codes'))
  );
  return { state, calls };
}

export const KEYWORDS: PopeyeKeyword[] = [
  { name: 'Madrasi' },
  { name: 'Circe', syntax: 'Optional: Circe variant' },
  { name: 'Anticirce', syntax: 'Circe family' },
  { name: 'Defence', syntax: 'Defence <moves>' },
  { name: 'MaxSolutions', syntax: 'MaxSolutions <n>' }
];

export function applied(fen: string, fields: ProblemFields): string {
  const result = applyProblem(fen, fields);
  if (result.error) throw new Error(result.error.message);
  return result.value;
}
