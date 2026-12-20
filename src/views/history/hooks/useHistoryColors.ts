import { useBoardAppearance } from '@/modules/appearance/BoardAppearanceContext';

export function useHistoryColors() {
  const { lightSquare, darkSquare, pieceStyle } = useBoardAppearance();
  return { lightSquare, darkSquare, pieceStyle };
}
