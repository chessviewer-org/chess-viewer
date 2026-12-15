import { useCallback, useEffect, useRef } from 'react';

import { paletteShortcut } from '@/components/interactions/PiecePalette/paletteShortcuts';
import type { BoardCell } from '@/shared/types';
import { isTextEntryTarget } from '@/shared/utils/pageScroll';

export function usePaletteKeyboard({
  selected,
  fairy,
  enabled,
  onPick
}: {
  selected: BoardCell | null | undefined;
  fairy: boolean;
  enabled: boolean;
  onPick: ((piece: BoardCell) => void) | undefined;
}) {
  const lastPiece = useRef<BoardCell | null>(null);
  useEffect(() => {
    if (selected) lastPiece.current = selected;
  }, [selected]);
  const pick = useCallback(
    (piece: BoardCell) => {
      lastPiece.current = piece;
      onPick?.(piece);
    },
    [onPick]
  );
  useEffect(() => {
    if (!enabled || !onPick) return;
    const keyboard = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        isTextEntryTarget(event.target)
      )
        return;
      const key = event.code.startsWith('Digit')
        ? event.code.slice(5)
        : event.key;
      const piece = paletteShortcut(
        key,
        selected ?? lastPiece.current,
        fairy,
        event.shiftKey
      );
      if (!piece) return;
      event.preventDefault();
      pick(piece);
    };
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  }, [selected, fairy, enabled, onPick, pick]);
  return pick;
}
