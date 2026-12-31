import { useEffect, useRef } from 'react';

import { isTextEntryTarget } from '@/lib/platform/pageScroll';

export function useEscapeKey(onEscape: () => void): void {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.repeat) return;
      if (!e.defaultPrevented && !e.isComposing) onEscape();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onEscape]);
}

export interface EditorKeyboardActions {
  onFlip?: (() => void) | undefined;
  onUndo?: (() => void) | undefined;
  onRedo?: (() => void) | undefined;
  onDelete?: (() => void) | undefined;
  onEscape?: (() => void) | undefined;
  onStart?: (() => void) | undefined;
  onPrevious?: (() => void) | undefined;
  onNext?: (() => void) | undefined;
  onEnd?: (() => void) | undefined;
}

const HISTORY_KEYS: Record<
  string,
  'onStart' | 'onPrevious' | 'onNext' | 'onEnd'
> = {
  ArrowUp: 'onStart',
  ArrowLeft: 'onPrevious',
  ArrowRight: 'onNext',
  ArrowDown: 'onEnd'
};

interface EditorKeyboardOptions {
  enabled?: boolean;
}

export function useEditorKeyboard(
  actions: EditorKeyboardActions,
  options: EditorKeyboardOptions = {}
): void {
  const { enabled = true } = options;

  const actionsRef = useRef(actions);
  useEffect(() => {
    actionsRef.current = actions;
  }, [actions]);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || isTextEntryTarget(e.target))
        return;

      const mod = e.ctrlKey || e.metaKey;
      const a = actionsRef.current;

      if (mod && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        if (e.shiftKey) a.onRedo?.();
        else a.onUndo?.();
        return;
      }
      if (mod && (e.key === 'y' || e.key === 'Y')) {
        e.preventDefault();
        a.onRedo?.();
        return;
      }

      if (!mod && !e.altKey) {
        if (e.key === 'f' || e.key === 'F') {
          e.preventDefault();
          a.onFlip?.();
          return;
        }
        if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          a.onDelete?.();
          return;
        }
        if (e.key === 'Escape') {
          a.onEscape?.();
          return;
        }
        const step = HISTORY_KEYS[e.key];
        const go = step && !e.shiftKey ? a[step] : undefined;
        if (go) {
          e.preventDefault();
          go();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled]);
}
