import type { ActiveHistoryEntry } from '@/lib/types';
import { recordPosition } from '@/modules/history/store/historySnapshot';

interface DraftSessionOptions {
  delay: number;
  getFen: () => string;
  getHistory: () => ActiveHistoryEntry[];
  update: (
    apply: (history: ActiveHistoryEntry[]) => ActiveHistoryEntry[]
  ) => void;
  isValid: (fen: string) => boolean;
}

export interface DraftSession {
  notify: () => void;
  save: (fen: string) => void;
  take: () => ActiveHistoryEntry[] | null;
  isPending: () => boolean;
  dispose: () => void;
}

export function createDraftSession(options: DraftSessionOptions): DraftSession {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let sessionId: string | null = null;

  const stop = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };

  return {
    notify() {
      sessionId ??= `drag-${Date.now()}`;
      stop();
      timer = setTimeout(() => {
        timer = null;
        const fen = options.getFen();
        const id = sessionId ?? undefined;
        if (options.isValid(fen))
          options.update((history) => recordPosition(history, fen, 'drag', id));
      }, options.delay);
    },

    save(fen) {
      const id = sessionId ?? undefined;
      stop();
      sessionId = null;
      if (options.isValid(fen))
        options.update((history) => recordPosition(history, fen, 'manual', id));
    },

    take() {
      if (!timer) return null;
      stop();
      const fen = options.getFen();
      if (!options.isValid(fen)) return null;
      return recordPosition(
        options.getHistory(),
        fen,
        'drag',
        sessionId ?? undefined
      );
    },

    isPending: () => timer !== null,
    dispose: stop
  };
}
