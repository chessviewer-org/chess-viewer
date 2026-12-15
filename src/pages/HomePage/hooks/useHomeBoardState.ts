import { useEffect } from 'react';

import { useBoardAppearance } from '@/shared/contexts/BoardAppearanceContext';
import { useLocalStorage } from '@/shared/hooks/useLocalStorage';
import {
  isFairyFEN,
  MAX_POSITION_LENGTH,
  validateFEN
} from '@/shared/utils/fenParser';
import { normalizeExportQuality } from '@/shared/utils/imageOptimizer';

export function useHomeBoardState(variant: 'standard' | 'fairy' = 'standard') {
  const [fen, setFen] = useLocalStorage<string>(
    variant === 'fairy' ? 'fairy-position' : 'chess-fen',
    variant === 'fairy'
      ? '8/8/8/8/8/8/8/8 w - - 0 1'
      : 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
  );

  useEffect(() => {
    const loadShared = () => {
      const fragment = new URLSearchParams(window.location.hash.slice(1));
      const shared =
        new URLSearchParams(window.location.search).get('fen') ??
        fragment.get('position');
      if (!shared) return;
      if (variant === 'standard' && isFairyFEN(shared)) {
        window.location.replace(
          `/fairy-chess#position=${encodeURIComponent(shared)}`
        );
        return;
      }
      if (shared.length <= MAX_POSITION_LENGTH && validateFEN(shared)) {
        setFen(shared);
      }
      const url = new URL(window.location.href);
      url.searchParams.delete('fen');
      if (fragment.has('position')) url.hash = '';
      window.history.replaceState({}, document.title, url.toString());
    };
    loadShared();
    window.addEventListener('hashchange', loadShared);
    return () => window.removeEventListener('hashchange', loadShared);
  }, [setFen, variant]);

  const { pieceStyle, lightSquare, darkSquare } = useBoardAppearance();

  const [boardSize, setBoardSize] = useLocalStorage<number>(
    'chess-board-size',
    4
  );
  const [flipped, setFlipped] = useLocalStorage<boolean>(
    'chess-flipped',
    false
  );
  const [fileName, setFileName] = useLocalStorage<string>(
    'chess-file-name',
    'chess-position'
  );
  const [storedExportQuality, setExportQuality] = useLocalStorage<number>(
    'chess-export-quality',
    2
  );
  const exportQuality = normalizeExportQuality(storedExportQuality);

  return {
    fen:
      variant === 'standard' && isFairyFEN(fen)
        ? 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
        : fen,
    setFen,
    pieceStyle,
    lightSquare,
    darkSquare,
    boardSize,
    setBoardSize,
    flipped,
    setFlipped,
    fileName,
    setFileName,
    exportQuality,
    setExportQuality
  };
}
