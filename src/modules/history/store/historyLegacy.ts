import { safeJSONParse } from '@chessviewer-org/chess-viewer';

import { asArchived, type Card } from './historyDbCore';
import { mergeEntries } from './historyRevision';

const LEGACY_HISTORY_KEY = 'fen-history';
const LEGACY_ARCHIVE_KEY = 'fen-archive';

function keysFor(owner: string | null) {
  const suffix = owner === null ? '' : `:${owner}`;
  return {
    history: `${LEGACY_HISTORY_KEY}${suffix}`,
    archive: `${LEGACY_ARCHIVE_KEY}${suffix}`
  };
}

export function clearLegacy(owner: string | null): void {
  const keys = keysFor(owner);
  localStorage.removeItem(keys.history);
  localStorage.removeItem(keys.archive);
}

function parseCards(raw: string | null): Card[] {
  const parsed = safeJSONParse<unknown>(raw, []);
  return Array.isArray(parsed) ? (parsed as Card[]) : [];
}

export function readLegacy(owner: string | null): Card[] | null {
  const keys = keysFor(owner);
  const history = localStorage.getItem(keys.history);
  const archive = localStorage.getItem(keys.archive);
  if (history === null && archive === null) return null;
  const active = parseCards(history);
  const ids = new Set(active.map((card) => card.id));
  return [
    ...active,
    ...parseCards(archive)
      .filter((card) => !ids.has(card.id))
      .map(asArchived)
  ];
}

function mergeLists(incoming: Card[], current: Card[]): Card[] {
  const byId = new Map(current.map((card) => [card.id, card]));
  for (const card of incoming) {
    const known = byId.get(card.id);
    byId.set(card.id, known ? mergeEntries(card, known) : card);
  }
  return [...byId.values()];
}

function storeFallback(cards: Card[], owner: string | null): void {
  const keys = keysFor(owner);
  if (cards.length === 0) clearLegacy(owner);
  else {
    localStorage.setItem(keys.history, JSON.stringify(cards));
    localStorage.removeItem(keys.archive);
  }
}

export function writeFallback(puts: Card[], owner: string | null): Card[] {
  const current = readLegacy(owner) ?? [];
  const known = new Map(current.map((card) => [card.id, card]));
  const merged = puts.map((card) => {
    const existing = known.get(card.id);
    return existing ? mergeEntries(card, existing) : card;
  });
  storeFallback(mergeLists(merged, current), owner);
  return merged;
}

export function dropFallback(ids: Set<number>, owner: string | null): void {
  const remaining = (readLegacy(owner) ?? []).filter(
    (card) => !ids.has(card.id)
  );
  storeFallback(remaining, owner);
}
