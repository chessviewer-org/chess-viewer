import { isFairyFEN, parseFEN } from '@/lib/chess/fenParser';
import {
  isPopeye,
  parsePopeye,
  popeyeStipulation
} from '@/lib/popeye/document';
import type { ChessBoard, HistoryEntryMeta, HistoryKind } from '@/lib/types';
import { plainText } from '@/lib/utils/plainText';

export const MAX_TITLE_LENGTH = 120;
export const MAX_NOTE_LENGTH = 4000;
export const MAX_TAGS = 16;
export const MAX_TAG_LENGTH = 32;

const INFO_CACHE_LIMIT = 5000;

export interface PositionInfo {
  kind: HistoryKind;
  pieces: number;
  sideToMove?: 'w' | 'b';
  title?: string;
  author?: string;
  stipulation?: string;
  conditions?: string;
}

const infoCache = new Map<string, PositionInfo>();

function countPieces(board: ChessBoard): number {
  return board.flat().filter(Boolean).length;
}

function readInfo(fen: string): PositionInfo {
  if (isPopeye(fen)) {
    const info: PositionInfo = { kind: 'popeye', pieces: 0 };
    try {
      const doc = parsePopeye(fen);
      const values = (keyword: string) =>
        doc.commands
          .filter((command) => command.keyword === keyword)
          .map((command) => command.value.trim())
          .filter(Boolean);
      info.pieces = countPieces(doc.board);
      const title = values('title')[0];
      const author = values('author')[0];
      const stipulation = popeyeStipulation(doc.commands)?.value.trim();
      const conditions = values('condition').join(', ');
      if (title) info.title = title;
      if (author) info.author = author;
      if (stipulation) info.stipulation = stipulation;
      if (conditions) info.conditions = conditions;
    } catch {
      return info;
    }
    return info;
  }

  const info: PositionInfo = {
    kind: isFairyFEN(fen) ? 'fairy' : 'standard',
    pieces: 0
  };
  try {
    info.pieces = countPieces(parseFEN(fen));
  } catch {
    return info;
  }
  const side = fen.trim().split(/\s+/)[1];
  if (side === 'w' || side === 'b') info.sideToMove = side;
  return info;
}

export function describePosition(fen: string): PositionInfo {
  const cached = infoCache.get(fen);
  if (cached) return cached;
  if (infoCache.size >= INFO_CACHE_LIMIT) infoCache.clear();
  const info = readInfo(fen);
  infoCache.set(fen, info);
  return info;
}

export function displayTitle(
  entry: HistoryEntryMeta & { fen: string }
): string {
  return entry.title ?? describePosition(entry.fen).title ?? '';
}

export function normalizeTags(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const raw of input) {
    if (typeof raw !== 'string') continue;
    const tag = plainText(raw, MAX_TAG_LENGTH);
    const key = tag.toLowerCase();
    if (!tag || seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
    if (tags.length >= MAX_TAGS) break;
  }
  return tags;
}

export function sanitizeMeta(input: {
  title?: unknown;
  note?: unknown;
  tags?: unknown;
}): HistoryEntryMeta {
  const meta: HistoryEntryMeta = {};
  const title =
    typeof input.title === 'string'
      ? input.title.trim().slice(0, MAX_TITLE_LENGTH)
      : '';
  const note =
    typeof input.note === 'string'
      ? input.note.trim().slice(0, MAX_NOTE_LENGTH)
      : '';
  const tags = normalizeTags(input.tags);
  if (title) meta.title = title;
  if (note) meta.note = note;
  if (tags.length > 0) meta.tags = tags;
  return meta;
}

export function withMeta<T extends HistoryEntryMeta>(
  entry: T,
  meta: HistoryEntryMeta
): T {
  const next = { ...entry };
  delete next.title;
  delete next.note;
  delete next.tags;
  return Object.assign(next, sanitizeMeta(meta));
}
