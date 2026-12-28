import { validateFEN } from 'problemist/fairy';
import { MAX_COMPOSITION_LENGTH } from 'problemist/popeye';

import type {
  ActiveHistoryEntry,
  ConflictField,
  HistoryConflict,
  HistoryEntryMeta,
  HistorySource,
  HistoryState,
  Revision
} from '@/lib/types';
import { REVISION_GROUPS } from '@/modules/history/sync/revisionVector';

import {
  MAX_NOTE_LENGTH,
  MAX_TITLE_LENGTH,
  normalizeTags,
  sanitizeMeta
} from './historyMetaCore';

const SOURCES: readonly HistorySource[] = ['manual', 'export', 'drag'];

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

const STATES: readonly HistoryState[] = ['active', 'archived', 'deleted'];
const CONFLICT_FIELDS: readonly ConflictField[] = [
  'composition',
  'title',
  'note',
  'tags'
];
const MAX_ACTOR_LENGTH = 64;
const MAX_ACTORS = 32;

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function sanitizeRevision(raw: unknown): Revision | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const actor = data['a'];
  if (!isCount(data['c']) || typeof actor !== 'string') return null;
  if (!actor || actor.length > MAX_ACTOR_LENGTH) return null;
  const vector = data['v'];
  if (!vector || typeof vector !== 'object') return null;
  const entries = Object.entries(vector).filter(
    ([key, value]) => key && key.length <= MAX_ACTOR_LENGTH && isCount(value)
  ) as Array<[string, number]>;
  if (entries.length === 0 || entries.length > MAX_ACTORS) return null;
  return { c: data['c'], a: actor, v: Object.fromEntries(entries) };
}

function sanitizeConflict(raw: unknown): HistoryConflict | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const field = CONFLICT_FIELDS.find((value) => value === data['field']);
  const rev = sanitizeRevision(data['rev']);
  if (!field || !rev) return null;
  const value = data['value'];
  if (field === 'tags') {
    const tags = normalizeTags(value);
    return { field, value: tags, rev };
  }
  if (typeof value !== 'string') return null;
  if (field === 'composition' && !validateFEN(value)) return null;
  const limit =
    field === 'title'
      ? MAX_TITLE_LENGTH
      : field === 'note'
        ? MAX_NOTE_LENGTH
        : MAX_COMPOSITION_LENGTH;
  return { field, value: value.slice(0, limit), rev };
}

function sanitizeSync(
  data: Record<string, unknown>
): Partial<ActiveHistoryEntry> {
  const result: Partial<ActiveHistoryEntry> = {};
  if (
    typeof data['updatedAt'] === 'number' &&
    Number.isFinite(data['updatedAt'])
  )
    result.updatedAt = data['updatedAt'];
  const raw = data['revs'];
  if (raw && typeof raw === 'object') {
    const revs: NonNullable<HistoryEntryMeta['revs']> = {};
    for (const group of REVISION_GROUPS) {
      const rev = sanitizeRevision((raw as Record<string, unknown>)[group]);
      if (rev) revs[group] = rev;
    }
    result.revs = revs;
  }
  if (Array.isArray(data['conflicts'])) {
    const conflicts = data['conflicts'].flatMap(
      (item) => sanitizeConflict(item) ?? []
    );
    if (conflicts.length > 0) result.conflicts = conflicts;
  }
  const state = STATES.find((value) => value === data['state']);
  if (state && state !== 'active') {
    result.state = state;
    result.archivedAt = finiteOr(data['archivedAt'], Date.now());
    result.archiveSource = data['archiveSource'] === 'auto' ? 'auto' : 'manual';
  }
  if (
    typeof data['dragSessionId'] === 'string' &&
    data['dragSessionId'].length <= MAX_ACTOR_LENGTH
  )
    result.dragSessionId = data['dragSessionId'];
  return result;
}

export function sanitizeCard(raw: unknown): ActiveHistoryEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  if (typeof data['id'] !== 'number' || !Number.isSafeInteger(data['id']))
    return null;
  if (typeof data['fen'] !== 'string' || !validateFEN(data['fen'])) return null;
  const now = Date.now();
  const createdAt = finiteOr(data['createdAt'], now);
  const source = SOURCES.find((value) => value === data['source']) ?? 'manual';
  return {
    id: data['id'],
    fen: data['fen'],
    createdAt,
    lastActiveAt: finiteOr(data['lastActiveAt'], createdAt),
    source,
    isFavorite: data['isFavorite'] === true,
    ...sanitizeSync(data),
    ...sanitizeMeta(data)
  };
}

export function sanitizeEntries(raw: unknown): ActiveHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => sanitizeCard(item) ?? []);
}

export function sanitizeArchive(raw: unknown): ActiveHistoryEntry[] {
  return sanitizeEntries(raw).map((entry) =>
    entry.state === 'archived' || entry.state === 'deleted'
      ? entry
      : {
          ...entry,
          state: 'archived',
          archivedAt: entry.archivedAt ?? entry.lastActiveAt,
          archiveSource: entry.archiveSource ?? 'manual'
        }
  );
}
