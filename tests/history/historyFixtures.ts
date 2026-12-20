import { mock } from 'node:test';

import { type ActiveHistoryEntry } from '@/lib/types';
import { createDraftSession } from '@/modules/editor/draftSession';

export const A = '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1';

export const B = '7k/5K2/8/8/8/8/6Q1/8 w - - 0 1';

export const POPEYE = (condition: string, stipulation = 'h#2') =>
  `BeginProblem\nAuthor Test Composer\nTitle Study\nStipulation ${stipulation}\nCondition ${condition}\nPieces White Ke1 Black Ke8\nEndProblem`;

export function entry(
  id: number,
  fen: string,
  extra: Partial<ActiveHistoryEntry> = {}
): ActiveHistoryEntry {
  return {
    id,
    fen,
    createdAt: id,
    lastActiveAt: id,
    source: 'manual',
    isFavorite: false,
    ...extra
  };
}

export function harness() {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  let history: ActiveHistoryEntry[] = [];
  let fen = A;
  const session = createDraftSession({
    delay: 3000,
    getFen: () => fen,
    getHistory: () => history,
    update: (apply) => {
      history = apply(history);
    },
    isValid: () => true
  });
  return {
    session,
    get history() {
      return history;
    },
    edit(next: string) {
      fen = next;
      session.notify();
    }
  };
}

export const rev = (c: number, a: string, v: Record<string, number>) => ({
  c,
  a,
  v
});
