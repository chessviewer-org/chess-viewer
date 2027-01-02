import { isFairyFEN, validateFEN } from 'problemist/fairy';
import { useEffect } from 'react';

import { useLocalStorage } from '@/lib/hooks/useLocalStorage';
import { normalizeExportQuality } from '@/lib/platform/imageOptimizer';
import { changeAddress } from '@/lib/routing/address';
import { useBoardAppearance } from '@/modules/appearance/hooks/useBoardAppearance';

export function useHomeBoardState(variant: 'standard' | 'fairy' = 'standard') {
  const initialFen =
    variant === 'fairy'
      ? '8/8/8/8/8/8/8/8 w - - 0 1'
      : 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const [fen, setFen] = useLocalStorage<string>(
    variant === 'fairy' ? 'fairy-position' : 'chess-fen',
    initialFen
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
      if (validateFEN(shared)) setFen(shared);
      const url = new URL(window.location.href);
      url.searchParams.delete('fen');
      if (fragment.has('position')) url.hash = '';
      changeAddress(url.href, { replace: true });
    };
    loadShared();
    window.addEventListener('hashchange', loadShared);
    return () => window.removeEventListener('hashchange', loadShared);
  }, [setFen, variant]);

  const { pieceStyle, lightSquare, darkSquare } = useBoardAppearance();

  const [boardSize] = useLocalStorage<number>('chess-board-size', 4);
  const [flipped, setFlipped] = useLocalStorage<boolean>(
    'chess-flipped',
    false
  );
  const [storedExportQuality] = useLocalStorage<number>(
    'chess-export-quality',
    2
  );
  const exportQuality = normalizeExportQuality(storedExportQuality);

  return {
    fen:
      !fen.trim() || (variant === 'standard' && isFairyFEN(fen))
        ? initialFen
        : fen,
    setFen,
    pieceStyle,
    lightSquare,
    darkSquare,
    boardSize,
    flipped,
    setFlipped,
    exportQuality
  };
}
