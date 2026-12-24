import { useEffect, useState } from 'react';

import { useLatestRef } from '@/lib/hooks/useLatestRef';

export function useElapsedTime(running: boolean, baseMs: number) {
  const [elapsed, setElapsed] = useState<number | null>(null);
  const baseRef = useLatestRef(baseMs);

  useEffect(() => {
    if (!running) return;
    const start = performance.now() - baseRef.current;
    const timer = setInterval(() => setElapsed(performance.now() - start), 100);
    return () => {
      clearInterval(timer);
      setElapsed(null);
    };
  }, [running, baseRef]);

  return running && elapsed !== null ? elapsed : baseMs;
}
