import { useCallback, useEffect, useId, useRef, useState } from 'react';

import { useLocalStorage } from '@/lib/hooks/useLocalStorage';
import {
  readReducedMotionPreference,
  resolveReducedMotion
} from '@/lib/preferences/reducedMotion';

const CLOSE_MS = 180;

interface Resets {
  clearSelection: () => void;
  clearAnimation: () => void;
}

export function useAnalysisPanel(
  variant: string,
  { clearSelection, clearAnimation }: Resets
) {
  const [open, setOpen] = useLocalStorage<boolean>(
    `analysis-open-${variant}`,
    false
  );
  const [mounted, setMounted] = useState(false);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const panelId = useId();

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const close = useCallback(() => {
    const focused = document.activeElement;
    const panel = document.getElementById(panelId);
    const restoreFocus = panel?.contains(focused);
    clearAnimation();
    const finish = () => {
      setOpen(false);
      setClosing(false);
      if (!restoreFocus) return;
      requestAnimationFrame(() => {
        if (
          document.activeElement !== focused &&
          document.activeElement !== document.body
        )
          return;
        const triggers = document.querySelectorAll<HTMLButtonElement>(
          `button[aria-controls="${panelId}"]`
        );
        [...triggers]
          .find((button) => button.getClientRects().length > 0)
          ?.focus({ preventScroll: true });
      });
    };
    if (resolveReducedMotion(readReducedMotionPreference())) {
      finish();
    } else {
      setClosing(true);
      clearTimeout(closeTimer.current);
      closeTimer.current = setTimeout(finish, CLOSE_MS);
    }
  }, [panelId, setOpen, clearAnimation]);

  const toggle = useCallback(() => {
    clearSelection();
    if (open && !closing) {
      close();
      return;
    }
    clearTimeout(closeTimer.current);
    setClosing(false);
    setMounted(true);
    setOpen(true);
  }, [open, closing, clearSelection, close, setOpen]);

  return { open, mounted, closing, panelId, close, toggle };
}
