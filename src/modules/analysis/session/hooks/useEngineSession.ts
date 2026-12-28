import { useEffect, useLayoutEffect, useState } from 'react';

import { ENGINE_IDLE_MS, SEARCH_DEBOUNCE_MS } from '@/lib/engines/core/limits';
import type { Notify } from '@/lib/engines/core/types';
import { useStartError } from '@/modules/analysis/hooks/useStartError';
import {
  type EngineAdapter,
  EngineSession,
  type SessionState
} from '@/modules/analysis/session/controller';
import type { EvaluationStore } from '@/modules/analysis/session/evaluationStore';

export function useEngineSession<Request, State extends SessionState>({
  request,
  active,
  enabled,
  retry,
  initial,
  retain,
  create,
  store,
  onNotify
}: {
  request: Request;
  active: boolean;
  enabled: boolean;
  retry: number;
  initial: State;
  retain: (previous: State, incoming: State) => State;
  create: (publish: (state: State) => void) => EngineAdapter<Request>;
  store?: EvaluationStore<State> | undefined;
  onNotify?: Notify | undefined;
}): State {
  const key = JSON.stringify(request);
  const [{ session, prefetched }] = useState(() => {
    const session = new EngineSession(initial, retain);
    const prefetched = store?.takePrefetched();
    if (prefetched) session.hydrate(prefetched);
    return { session, prefetched: !!prefetched };
  });
  const [state, setState] = useState(() =>
    prefetched ? session.select(key) : initial
  );
  const [hydrated, setHydrated] = useState(!store || prefetched);
  const [adapter] = useState(() =>
    create((next) => {
      const visible = session.receive(next);
      if (!visible) return;
      setState(visible);
      store?.record(session.selected, visible);
    })
  );
  const [retryState] = useState(() => ({ value: retry }));
  const errors = useStartError(onNotify);

  useEffect(() => {
    adapter.prepare?.();
    return () => adapter.destroy();
  }, [adapter]);

  const idle = !active || !enabled;
  useEffect(() => {
    if (!idle || !adapter.release) return;
    const timer = setTimeout(adapter.release, ENGINE_IDLE_MS);
    return () => clearTimeout(timer);
  }, [adapter, idle]);

  useEffect(() => {
    if (!store) return;
    let mounted = true;
    if (!prefetched)
      void store
        .load()
        .then((saved) => session.hydrate(saved))
        .catch(() => {})
        .finally(() => {
          if (mounted) setHydrated(true);
        });
    const flush = () => store.flush();
    window.addEventListener('pagehide', flush);
    return () => {
      mounted = false;
      window.removeEventListener('pagehide', flush);
      store.flush();
    };
  }, [store, session, prefetched]);

  useLayoutEffect(() => {
    if (!hydrated) return;
    adapter.pause();
    const restored = session.select(key);
    if (retryState.value !== retry) {
      retryState.value = retry;
      session.invalidate();
    }
    if (!active || !enabled) {
      setState(session.suspend());
      return;
    }
    if (session.complete) {
      setState(restored);
      return;
    }
    setState(session.begin());
    const timer = setTimeout(() => {
      try {
        adapter.start(request);
        errors.clear();
      } catch (error) {
        setState(session.fail(errors.fail(error)));
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      adapter.pause();
      store?.record(session.selected, session.suspend());
    };
  }, [
    hydrated,
    store,
    adapter,
    session,
    key,
    request,
    active,
    enabled,
    retry,
    retryState,
    errors
  ]);
  return state;
}
