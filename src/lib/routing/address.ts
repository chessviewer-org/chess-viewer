export interface NavigateOptions {
  replace?: boolean;
  state?: unknown;
}

export type Navigate = (to: string, options?: NavigateOptions) => void;

const BROWSER_EVENTS = ['popstate', 'hashchange'];
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

export function subscribeToAddress(listener: () => void): () => void {
  if (listeners.size === 0)
    BROWSER_EVENTS.forEach((event) => window.addEventListener(event, notify));
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0)
      BROWSER_EVENTS.forEach((event) =>
        window.removeEventListener(event, notify)
      );
  };
}

export const changeAddress: Navigate = (
  to,
  { replace = false, state = null } = {}
) => {
  if (replace) window.history.replaceState(state, '', to);
  else window.history.pushState(state, '', to);
  notify();
};
