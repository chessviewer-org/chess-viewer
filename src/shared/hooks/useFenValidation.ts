import { useEffect, useState } from 'react';

import { useValueChange } from '@/shared/hooks/useValueChange';
import { validateFENDetailed } from '@/shared/utils/fenParser';

export function useFenValidation(
  localFen: string,
  onValidFen: (fen: string) => void
) {
  const [error, setError] = useState<string | null>(null);
  const [isValid, setIsValid] = useState(false);

  const trimmed = localFen.trim();

  useValueChange(!trimmed, () => {
    setError(null);
    setIsValid(false);
  });

  useEffect(() => {
    if (!trimmed) return;

    const timer = setTimeout(() => {
      const result = validateFENDetailed(trimmed);

      setIsValid(result.isValid);
      setError(result.isValid ? null : result.errorMessage);

      if (result.isValid) {
        onValidFen(trimmed);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [trimmed, onValidFen]);

  return { error, isValid };
}
