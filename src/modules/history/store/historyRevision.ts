import type {
  ActiveHistoryEntry,
  ConflictField,
  HistoryConflict,
  Revision,
  RevisionGroup
} from '@/lib/types';
import {
  compareRevisions,
  CONFLICT_FIELDS,
  fingerprint,
  getDeviceId,
  GROUPS,
  groupValue,
  isConcurrent,
  newestRevision,
  nextRevision,
  observeCard,
  pickWinner,
  REVISION_GROUPS,
  revisionsOf,
  revOf,
  VALUE_GROUPS
} from '@/modules/history/sync/revisionVector';

export {
  fingerprint,
  getDeviceId,
  observeCard,
  REVISION_GROUPS
} from '@/modules/history/sync/revisionVector';

type Card = ActiveHistoryEntry;

export function conflictKey(conflict: HistoryConflict): string {
  return `${conflict.field}:${conflict.rev.a}:${conflict.rev.c}`;
}

function uniqueConflicts(conflicts: HistoryConflict[]): HistoryConflict[] {
  const byKey = new Map<string, HistoryConflict>();
  for (const conflict of conflicts) byKey.set(conflictKey(conflict), conflict);
  return [...byKey.values()].sort(
    (a, b) => b.rev.c - a.rev.c || a.rev.a.localeCompare(b.rev.a)
  );
}

export function revise<T extends Card>(
  after: T,
  before?: T,
  actor = getDeviceId()
): T {
  const revs = {
    ...(before ? revisionsOf(before) : {}),
    ...revisionsOf(after)
  };
  for (const group of REVISION_GROUPS) {
    const changed =
      !before ||
      fingerprint({ value: groupValue(before, group) }) !==
        fingerprint({ value: groupValue(after, group) });
    if (changed && (before || group !== 'conflicts'))
      revs[group] = nextRevision(revOf(before, group), actor);
  }
  return { ...after, updatedAt: Date.now(), revs };
}

export function mergeEntries<T extends Card>(x: T, y: T): T {
  if (fingerprint(x) === fingerprint(y)) return x;
  observeCard(x);
  observeCard(y);
  const newest =
    compareRevisions(newestRevision(x), newestRevision(y)) ||
    fingerprint(x).localeCompare(fingerprint(y));
  const merged = {
    ...(newest >= 0 ? x : y)
  } as unknown as Record<string, unknown>;
  const revs: Partial<Record<RevisionGroup, Revision>> = {};
  const detected: HistoryConflict[] = [];

  for (const group of VALUE_GROUPS) {
    const [winner, loser] = pickWinner(x, y, group);
    const source = winner as unknown as Record<string, unknown>;
    for (const key of GROUPS[group]) {
      if (source[key] === undefined) delete merged[key];
      else merged[key] = source[key];
    }
    const wr = revOf(winner, group);
    const lr = revOf(loser, group);
    if (wr) revs[group] = wr;
    const value = groupValue(loser, group);
    if (
      wr &&
      lr &&
      CONFLICT_FIELDS.includes(group as ConflictField) &&
      isConcurrent(wr, lr) &&
      value !== undefined &&
      fingerprint({ value }) !==
        fingerprint({ value: groupValue(winner, group) })
    )
      detected.push({
        field: group as ConflictField,
        value: value as string | string[],
        rev: lr
      });
  }

  const xr = revOf(x, 'conflicts');
  const yr = revOf(y, 'conflicts');
  const tied = compareRevisions(xr, yr) === 0;
  const [listOwner] = pickWinner(x, y, 'conflicts');
  const conflicts = uniqueConflicts([
    ...(tied
      ? [...(x.conflicts ?? []), ...(y.conflicts ?? [])]
      : (listOwner.conflicts ?? [])),
    ...detected
  ]);
  const listRevision = revOf(listOwner, 'conflicts');
  if (listRevision) revs.conflicts = listRevision;
  if (conflicts.length > 0) merged['conflicts'] = conflicts;
  else delete merged['conflicts'];

  merged['revs'] = revs;
  merged['createdAt'] = Math.min(x.createdAt, y.createdAt);
  merged['lastActiveAt'] = Math.max(x.lastActiveAt, y.lastActiveAt);
  merged['updatedAt'] = Math.max(x.updatedAt ?? 0, y.updatedAt ?? 0);
  return merged as unknown as T;
}

export function mergeNewest<T extends Card>(primary: T[], secondary: T[]): T[] {
  const byId = new Map<number, T>();
  for (const entry of [...secondary, ...primary]) {
    const known = byId.get(entry.id);
    if (known) byId.set(entry.id, mergeEntries(entry, known));
    else {
      observeCard(entry);
      byId.set(entry.id, entry);
    }
  }
  return [...byId.values()];
}
