import { EMPTY_FEN, STARTING_FEN } from 'problemist';
import { normalizePositionFEN, validateFEN } from 'problemist/fairy';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import { hideInvisible } from '@/lib/popeye/invisible';
import { useFenValidation } from '@/modules/editor/Fen/hooks/useFenValidation';

function sameFen(draft: string, fen: string): boolean {
  try {
    return (
      normalizePositionFEN(hideInvisible(draft)) === normalizePositionFEN(fen)
    );
  } catch {
    return false;
  }
}

export function useFenDraft(
  fen: string,
  onChange: (fen: string) => void,
  onBlur?: () => void,
  onReplace: (fen: string) => void = onChange
) {
  const [localFen, setLocalFen] = useState<string>(fen);
  const lastEmittedFenRef = useRef<string>(fen);
  const localFenRef = useRef(localFen);

  useLayoutEffect(() => {
    localFenRef.current = localFen;
  }, [localFen]);

  useEffect(() => {
    if (
      fen !== localFenRef.current &&
      fen !== lastEmittedFenRef.current &&
      !sameFen(lastEmittedFenRef.current, fen)
    ) {
      setLocalFen(fen);
      lastEmittedFenRef.current = fen;
    }
  }, [fen]);

  const handleValidFenSync = useCallback(
    (validFen: string) => {
      if (
        validFen !== hideInvisible(localFenRef.current.trim()) ||
        validFen === lastEmittedFenRef.current
      )
        return;
      lastEmittedFenRef.current = validFen;
      onChange(validFen);
    },
    [onChange]
  );

  const { error: fenError } = useFenValidation(
    hideInvisible(localFen),
    handleValidFenSync
  );
  const setDraft = useCallback(
    (value: string) => {
      setLocalFen(value);
      const trimmed = hideInvisible(value.trim());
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
      onReplace(nextFen);
    },
    [onReplace]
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
    else if (localFen !== fen) onChange(hideInvisible(localFen));
    onBlur?.();
  }, [localFen, fen, onChange, onBlur]);

  return {
    localFen,
    fenError,
    setDraft,
    handleBlur,
    handleStartPosition,
    handleClearBoard
  };
}
