import { useBoardAppearance } from '@/shared/contexts/BoardAppearanceContext';

export function useHistoryColors() {
  const { lightSquare, darkSquare, pieceStyle } = useBoardAppearance();
  return { lightSquare, darkSquare, pieceStyle };
}
