import { useCallback, useRef, useState } from 'react';

import type { PreviewMove } from '@/lib/engines/core/types';

interface AnimatedMove {
  id: number;
  move: PreviewMove;
}

export function useMoveAnimation() {
  const [animated, setAnimated] = useState<AnimatedMove | null>(null);
  const sequence = useRef(0);

  const clear = useCallback(() => setAnimated(null), []);
  const show = useCallback(
    (move: PreviewMove | null | undefined) =>
      setAnimated(move?.animation ? { id: ++sequence.current, move } : null),
    []
  );
  const finish = useCallback(
    (id: number) =>
      setAnimated((current) => (current?.id === id ? null : current)),
    []
  );

  return { animated, show, clear, finish };
}
