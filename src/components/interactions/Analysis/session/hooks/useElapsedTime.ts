import { useEffect, useState } from 'react';

export function useElapsedTime(running: boolean, baseMs: number) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!running) {
      setElapsed(baseMs);
      return;
    }
    const start = performance.now() - baseMs;
    const timer = setInterval(() => setElapsed(performance.now() - start), 100);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restarts only when the run state flips
  }, [running]);

  return elapsed;
}
