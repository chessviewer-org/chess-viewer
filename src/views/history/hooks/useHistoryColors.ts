import { useBoardAppearance } from '@/modules/appearance/hooks/useBoardAppearance';

export function useHistoryColors() {
  const { lightSquare, darkSquare, pieceStyle } = useBoardAppearance();
  return { lightSquare, darkSquare, pieceStyle };
}
