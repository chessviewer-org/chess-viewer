import { partitionByArchiveStatus } from '@chessviewer-org/chess-viewer';

import type {
  ActiveHistoryEntry,
  ArchiveSource,
  HistoryState
} from '@/shared/types';

import { revise } from './historyRevision';
import { detachDraft, isActive } from './historySnapshot';

export function setLifecycle(
  card: ActiveHistoryEntry,
  state: HistoryState,
  archiveSource: ArchiveSource = 'manual'
): ActiveHistoryEntry {
  const next = detachDraft(card);
  if (state === 'active') {
    delete next.state;
    delete next.archivedAt;
    delete next.archiveSource;
    next.lastActiveAt = Date.now();
  } else {
    next.state = state;
    next.archivedAt = card.archivedAt ?? Date.now();
    next.archiveSource = card.archiveSource ?? archiveSource;
    if (state === 'archived' && card.state !== 'archived') {
      next.archivedAt = Date.now();
      next.archiveSource = archiveSource;
    }
  }
  return revise(next, card);
}

export function changeLifecycle(
  cards: ActiveHistoryEntry[],
  ids: Iterable<number>,
  state: HistoryState,
  archiveSource?: ArchiveSource
): ActiveHistoryEntry[] {
  const targets = new Set(ids);
  return cards.map((card) =>
    targets.has(card.id) && (card.state ?? 'active') !== state
      ? setLifecycle(card, state, archiveSource)
      : card
  );
}

export function autoArchive(cards: ActiveHistoryEntry[]): {
  cards: ActiveHistoryEntry[];
  archivedCount: number;
} {
  const { toArchive } = partitionByArchiveStatus(cards.filter(isActive));
  if (toArchive.length === 0) return { cards, archivedCount: 0 };
  return {
    cards: changeLifecycle(
      cards,
      toArchive.map((card) => card.id),
      'archived',
      'auto'
    ),
    archivedCount: toArchive.length
  };
}
