import type {
  ActiveHistoryEntry,
  ConflictField,
  Revision,
  RevisionGroup
} from '@/lib/types';

const DEVICE_KEY = 'chessviewer-device-id';

export const GROUPS: Record<
  Exclude<RevisionGroup, 'conflicts'>,
  readonly (keyof ActiveHistoryEntry)[]
> = {
  composition: ['fen'],
  title: ['title'],
  note: ['note'],
  tags: ['tags'],
  favorite: ['isFavorite'],
  lifecycle: ['state', 'archivedAt', 'archiveSource']
};

export const VALUE_GROUPS = Object.keys(GROUPS) as Array<keyof typeof GROUPS>;
export const REVISION_GROUPS: readonly RevisionGroup[] = [
  ...VALUE_GROUPS,
  'conflicts'
];
export const CONFLICT_FIELDS: readonly ConflictField[] = [
  'composition',
  'title',
  'note',
  'tags'
];

type Card = ActiveHistoryEntry;

let counter = 0;
let deviceId: string | null = null;

function randomId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function getDeviceId(): string {
  if (deviceId) return deviceId;
  try {
    deviceId = localStorage.getItem(DEVICE_KEY);
    if (!deviceId) {
      deviceId = randomId();
      localStorage.setItem(DEVICE_KEY, deviceId);
    }
  } catch {
    deviceId = randomId();
  }
  return deviceId;
}

function isRevision(value: unknown): value is Revision {
  if (!value || typeof value !== 'object') return false;
  const rev = value as Partial<Revision>;
  return (
    typeof rev.c === 'number' &&
    typeof rev.a === 'string' &&
    !!rev.v &&
    typeof rev.v === 'object'
  );
}

export function revisionsOf(
  card: Card
): Partial<Record<RevisionGroup, Revision>> {
  const result: Partial<Record<RevisionGroup, Revision>> = {};
  for (const [group, rev] of Object.entries(card.revs ?? {}))
    if (isRevision(rev)) result[group as RevisionGroup] = rev;
  return result;
}

export const revOf = (card: Card | undefined, group: RevisionGroup) =>
  card ? revisionsOf(card)[group] : undefined;

function observeRevision(rev: Revision | undefined): void {
  if (rev) counter = Math.max(counter, rev.c);
}

export function observeCard(card: Card): void {
  for (const rev of Object.values(revisionsOf(card))) observeRevision(rev);
  for (const conflict of card.conflicts ?? []) observeRevision(conflict.rev);
}

export function nextRevision(
  base: Revision | undefined,
  actor: string
): Revision {
  counter =
    Math.max(counter, base?.c ?? 0, ...Object.values(base?.v ?? {})) + 1;
  return { c: counter, a: actor, v: { ...base?.v, [actor]: counter } };
}

export function groupValue(card: Card, group: RevisionGroup): unknown {
  if (group === 'conflicts') return card.conflicts ?? [];
  const values = GROUPS[group].map((key) => card[key]);
  return values.length === 1 ? values[0] : values.map((value) => value ?? null);
}

export function fingerprint(entry: object): string {
  return JSON.stringify(entry, (_key, value: unknown) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(
          Object.entries(value).sort(([a], [b]) => a.localeCompare(b))
        )
      : value
  );
}

function dominates(x: Revision, y: Revision): boolean {
  return Object.entries(y.v).every(([actor, n]) => (x.v[actor] ?? 0) >= n);
}

export function compareRevisions(
  x: Revision | undefined,
  y: Revision | undefined
): number {
  if (!x || !y) return x ? 1 : y ? -1 : 0;
  const xy = dominates(x, y);
  const yx = dominates(y, x);
  if (xy && !yx) return 1;
  if (yx && !xy) return -1;
  return x.c - y.c || (x.a < y.a ? -1 : x.a > y.a ? 1 : 0);
}

export function isConcurrent(x: Revision, y: Revision): boolean {
  return dominates(x, y) === dominates(y, x);
}

export function pickWinner(
  x: Card,
  y: Card,
  group: RevisionGroup
): [winner: Card, loser: Card] {
  const order =
    compareRevisions(revOf(x, group), revOf(y, group)) ||
    fingerprint({ value: groupValue(x, group) }).localeCompare(
      fingerprint({ value: groupValue(y, group) })
    );
  return order >= 0 ? [x, y] : [y, x];
}

export function newestRevision(card: Card): Revision | undefined {
  return Object.values(revisionsOf(card)).sort(compareRevisions).at(-1);
}
