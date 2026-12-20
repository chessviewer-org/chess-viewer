import { EMPTY_FEN, STARTING_FEN } from '@chessviewer-org/chess-viewer';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import { normalizePositionFEN, validateFEN } from '@/lib/chess/fenParser';
import { useFenValidation } from '@/modules/editor/Fen/hooks/useFenValidation';

function sameFen(draft: string, fen: string): boolean {
  try {
    return normalizePositionFEN(draft) === normalizePositionFEN(fen);
  } catch {
    return false;
  }
}

export function useFenDraft(
  fen: string,
  onChange: (fen: string) => void,
  onBlur?: () => void
) {
  const [localFen, setLocalFen] = useState<string>(fen);
  const lastEmittedFenRef = useRef<string>(fen);
  const localFenRef = useRef(localFen);

  useLayoutEffect(() => {
    localFenRef.current = localFen;
  }, [localFen]);

  useEffect(() => {
    if (
      fen !== localFen &&
      fen !== lastEmittedFenRef.current &&
      !sameFen(lastEmittedFenRef.current, fen)
    ) {
      setLocalFen(fen);
      lastEmittedFenRef.current = fen;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen]);

  const handleValidFenSync = useCallback(
    (validFen: string) => {
      if (
        validFen !== localFenRef.current.trim() ||
        validFen === lastEmittedFenRef.current
      )
        return;
      lastEmittedFenRef.current = validFen;
      onChange(validFen);
    },
    [onChange]
  );

  const { error: fenError } = useFenValidation(localFen, handleValidFenSync);
  const setDraft = useCallback(
    (value: string) => {
      setLocalFen(value);
      const trimmed = value.trim();
      // Commit valid edits in the input event, before navigation or reload.
      if (trimmed && validateFEN(trimmed)) {
        lastEmittedFenRef.current = trimmed;
        onChange(trimmed);
      }
    },
    [onChange]
  );

  const handleLoadFen = useCallback(
    (nextFen: string) => {
      setLocalFen(nextFen);
      lastEmittedFenRef.current = nextFen;
      onChange(nextFen);
    },
    [onChange]
  );

  const handleStartPosition = useCallback(
    () => handleLoadFen(STARTING_FEN),
    [handleLoadFen]
  );
  const handleClearBoard = useCallback(
    () => handleLoadFen(EMPTY_FEN),
    [handleLoadFen]
  );

  const handleBlur = useCallback(() => {
    if (sameFen(localFen, fen)) setLocalFen(fen);
    else if (localFen !== fen) onChange(localFen);
    onBlur?.();
  }, [localFen, fen, onChange, onBlur]);

  return {
    localFen,
    localFenRef,
    fenError,
    setDraft,
    handleBlur,
    handleStartPosition,
    handleClearBoard
  };
}
