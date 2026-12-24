import { createContext, useContext } from 'react';

interface BoardAppearance {
  lightSquare: string;
  darkSquare: string;
  pieceStyle: string;
  applyTheme: (light: string, dark: string) => void;
  setPieceStyle: (id: string) => void;
}

export const BoardAppearanceContext = createContext<BoardAppearance | null>(
  null
);

export function useBoardAppearance(): BoardAppearance {
  const appearance = useContext(BoardAppearanceContext);
  if (!appearance) throw new Error('BoardAppearanceProvider is required');
  return appearance;
}
