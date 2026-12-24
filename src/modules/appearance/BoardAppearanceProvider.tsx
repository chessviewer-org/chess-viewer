import { sanitizeHexColor } from 'problemist';
import { DEFAULT_DARK_SQUARE, DEFAULT_LIGHT_SQUARE } from 'problemist';
import { type ReactNode, useCallback, useMemo } from 'react';

import { BOARD_COLOR_KEYS } from '@/lib/chess/chessConstants';
import { useLocalStorage } from '@/lib/hooks/useLocalStorage';
import { BoardAppearanceContext } from '@/modules/appearance/hooks/useBoardAppearance';
import { useBoardPieceSet } from '@/modules/appearance/hooks/usePiece';
import { useSyncedBoardColors } from '@/modules/appearance/hooks/useTheme';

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
