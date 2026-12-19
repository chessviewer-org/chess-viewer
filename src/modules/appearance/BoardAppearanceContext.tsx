/* eslint-disable react-refresh/only-export-components */
import { sanitizeHexColor } from '@chessviewer-org/chess-viewer';
import {
  DEFAULT_DARK_SQUARE,
  DEFAULT_LIGHT_SQUARE
} from '@chessviewer-org/chess-viewer';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo
} from 'react';

import { BOARD_COLOR_KEYS } from '@/lib/chess/chessConstants';
import { useLocalStorage } from '@/lib/hooks/useLocalStorage';
import { useBoardPieceSet } from '@/modules/appearance/hooks/usePiece';
import { useSyncedBoardColors } from '@/modules/appearance/hooks/useTheme';

interface BoardAppearance {
  lightSquare: string;
  darkSquare: string;
  pieceStyle: string;
  applyTheme: (light: string, dark: string) => void;
  setPieceStyle: (id: string) => void;
}

const BoardAppearanceContext = createContext<BoardAppearance | null>(null);

interface BoardAppearanceProviderProps {
  children: ReactNode;
  accountId?: string | null;
}

export function BoardAppearanceProvider({
  children,
  accountId = null
}: BoardAppearanceProviderProps) {
  const [lightSquare, setLightSquare] = useLocalStorage(
    BOARD_COLOR_KEYS.LIGHT,
    DEFAULT_LIGHT_SQUARE
  );
  const [darkSquare, setDarkSquare] = useLocalStorage(
    BOARD_COLOR_KEYS.DARK,
    DEFAULT_DARK_SQUARE
  );
  const [pieceStyle, setPieceStyle] = useBoardPieceSet(accountId);
  useSyncedBoardColors(setLightSquare, setDarkSquare);
  const applyTheme = useCallback(
    (light: string, dark: string) => {
      setLightSquare(sanitizeHexColor(light, DEFAULT_LIGHT_SQUARE));
      setDarkSquare(sanitizeHexColor(dark, DEFAULT_DARK_SQUARE));
    },
    [setLightSquare, setDarkSquare]
  );
  const appearance = useMemo(
    () => ({ lightSquare, darkSquare, pieceStyle, setPieceStyle, applyTheme }),
    [lightSquare, darkSquare, pieceStyle, setPieceStyle, applyTheme]
  );

  return (
    <BoardAppearanceContext.Provider value={appearance}>
      {children}
    </BoardAppearanceContext.Provider>
  );
}

export function useBoardAppearance(): BoardAppearance {
  const appearance = useContext(BoardAppearanceContext);
  if (!appearance) throw new Error('BoardAppearanceProvider is required');
  return appearance;
}
