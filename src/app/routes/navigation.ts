import { flushSync } from 'preact/compat';

import { withViewTransition } from '@/lib/platform/viewTransition';
import type { Navigate, NavigateOptions } from '@/lib/routing/address';

export function navigateWithTransition(
  navigate: Navigate,
  to: string,
  options?: NavigateOptions
): void {
  const changesPage =
    new URL(to, window.location.href).pathname !== window.location.pathname;
  const go = () => {
    flushSync(() => {
      // Destination layout effects must see the new scroll position.
      if (changesPage) window.scrollTo(0, 0);
      navigate(to, options);
    });
  };
  if (changesPage) withViewTransition(go);
  else go();
}
