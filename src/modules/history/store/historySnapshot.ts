import { isPopeye } from 'problemist/popeye';

import {
  createHistoryEntry,
  sortByMostRecent,
  touchEntry
} from '@/lib/history/entries';
import type {
  ActiveHistoryEntry,
  HistoryConflict,
  HistoryEntryMeta,
  HistorySource
} from '@/lib/types';

import { conflictKey, revise } from './historyRevision';

export function getPositionKey(fen: string): string {
  if (isPopeye(fen))
    return fen
      .replaceAll(/\r\n?/g, '\n')
      .split('\n')
      .map((line) => line.trimEnd())
      .join('\n')
      .trim();
  return fen.trim().split(/\s+/).slice(0, 4).join(' ');
}

export function isActive(entry: { state?: string | undefined }): boolean {
  return (entry.state ?? 'active') === 'active';
}

export function detachDraft<T extends { dragSessionId?: string | undefined }>(
  entry: T
): T {
  const kept = { ...entry };
  delete kept.dragSessionId;
  return kept;
}

export function mergeImported(
  history: ActiveHistoryEntry[],
  imported: ActiveHistoryEntry[]
): ActiveHistoryEntry[] {
  const byKey = new Map(
    history
      .filter((entry) => entry.state !== 'deleted')
      .map((entry) => [getPositionKey(entry.fen), entry])
  );
  const ids = new Set(history.map((entry) => entry.id));
  const added: ActiveHistoryEntry[] = [];
  const merged = new Map<ActiveHistoryEntry, ActiveHistoryEntry>();
  for (const entry of imported) {
    const key = getPositionKey(entry.fen);
    const known = byKey.get(key);
    if (known) {
      const target = merged.get(known) ?? known;
      const patch: HistoryEntryMeta = {
        ...(target.title || !entry.title ? {} : { title: entry.title }),
        ...(target.note || !entry.note ? {} : { note: entry.note }),
        ...(target.tags?.length || !entry.tags?.length
          ? {}
          : { tags: entry.tags })
      };
      const favorite = !target.isFavorite && entry.isFavorite;
      if (!favorite && Object.keys(patch).length === 0) continue;
      merged.set(
        known,
        revise(
          { ...target, ...patch, isFavorite: target.isFavorite || favorite },
          target
        )
      );
      continue;
    }
    let id = entry.id;
    while (ids.has(id)) id++;
    ids.add(id);
    const next = detachDraft({ ...entry, id });
    byKey.set(key, next);
    added.push(next);
  }
  return sortByMostRecent(
    [...added, ...history].map((entry) => merged.get(entry) ?? entry)
  );
}

function uniqueId(cards: ActiveHistoryEntry[], preferred: number): number {
  const ids = new Set(cards.map((card) => card.id));
  let id = preferred;
  while (ids.has(id)) id++;
  return id;
}

function newCard(
  cards: ActiveHistoryEntry[],
  fen: string,
  source: HistorySource,
  sessionId?: string
): ActiveHistoryEntry {
  const card = createHistoryEntry(fen, source, sessionId);
  return { ...card, id: uniqueId(cards, card.id) };
}

export function recordPosition(
  history: ActiveHistoryEntry[],
  fen: string,
  source: HistorySource,
  sessionId?: string
): ActiveHistoryEntry[] {
  const key = getPositionKey(fen);
  const same = history.find(
    (entry) => isActive(entry) && getPositionKey(entry.fen) === key
  );
  if (same) {
    const promote = source === 'manual' && same.dragSessionId !== undefined;
    const kept = promote
      ? revise({ ...detachDraft(same), source: 'manual' as const }, same)
      : same;
    return sortByMostRecent(
      history.map((entry) => (entry === same ? touchEntry(kept) : entry))
    );
  }

  const draft = sessionId
    ? history.find(
        (entry) =>
          isActive(entry) &&
          entry.dragSessionId === sessionId &&
          !entry.isFavorite
      )
    : undefined;
  if (draft) {
    const updated = revise({ ...touchEntry(draft), fen }, draft);
    const next =
      source === 'manual'
        ? { ...detachDraft(updated), source: 'manual' as const }
        : updated;
    return sortByMostRecent(
      history.map((entry) => (entry === draft ? next : entry))
    );
  }

  return sortByMostRecent([
    revise(
      newCard(history, fen, source, source === 'drag' ? sessionId : undefined)
    ),
    ...history
  ]);
}

export function favoriteKeys(history: ActiveHistoryEntry[]): Set<string> {
  return new Set(
    history
      .filter((entry) => isActive(entry) && entry.isFavorite)
      .map((entry) => getPositionKey(entry.fen))
  );
}

export function setPositionFavorite(
  history: ActiveHistoryEntry[],
  fen: string,
  isFavorite: boolean
): ActiveHistoryEntry[] {
  const key = getPositionKey(fen);
  const recorded = isFavorite
    ? recordPosition(history, fen, 'manual')
    : history;
  return recorded.map((entry) =>
    isActive(entry) &&
    entry.isFavorite !== isFavorite &&
    getPositionKey(entry.fen) === key
      ? revise({ ...detachDraft(entry), isFavorite }, entry)
      : entry
  );
}

export type ConflictAction = 'use' | 'copy' | 'dismiss';

export function resolveConflict(
  cards: ActiveHistoryEntry[],
  id: number,
  conflict: HistoryConflict,
  action: ConflictAction
): ActiveHistoryEntry[] {
  const card = cards.find((entry) => entry.id === id);
  if (!card) return cards;
  const key = conflictKey(conflict);
  const next: ActiveHistoryEntry = { ...card };
  const remaining = (card.conflicts ?? []).filter(
    (item) => conflictKey(item) !== key
  );
  if (remaining.length > 0) next.conflicts = remaining;
  else delete next.conflicts;

  if (action === 'use') {
    const { field, value } = conflict;
    if (field === 'tags') next.tags = Array.isArray(value) ? value : [];
    else if (typeof value === 'string') {
      if (field === 'composition') next.fen = value;
      else if (value) next[field] = value;
      else delete next[field];
    }
  }

  const updated = cards.map((entry) =>
    entry === card ? touchEntry(revise(next, card)) : entry
  );
  if (action !== 'copy' || conflict.field !== 'composition') return updated;
  if (typeof conflict.value !== 'string') return updated;
  return sortByMostRecent([
    revise({
      ...newCard(updated, conflict.value, 'manual'),
      ...(card.title ? { title: `${card.title} (other version)` } : {}),
      ...(card.tags ? { tags: card.tags } : {})
    }),
    ...updated
  ]);
}
