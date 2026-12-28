import { useEffect, useRef, useState } from 'react';

import { useScrollLock } from '@/lib/hooks/useDOM';
import { useValueChange } from '@/lib/hooks/useValueChange';
import { usePath } from '@/lib/routing/hooks/useRouting';

const DESKTOP_QUERY = '(min-width: 800px)';

export function useSectionsMenu() {
  const location = usePath();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const donateRef = useRef<HTMLAnchorElement>(null);
  useScrollLock(open);

  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY);
    const close = () => setOpen(false);
    media.addEventListener('change', close);
    return () => media.removeEventListener('change', close);
  }, []);

  useValueChange(location, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLAnchorElement>('a')?.focus();
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        toggleRef.current?.focus();
      }
      if (event.key === 'Tab') {
        const links = [
          ...Array.from(
            panelRef.current?.querySelectorAll<HTMLAnchorElement>('a') ?? []
          ),
          ...(donateRef.current ? [donateRef.current] : [])
        ];
        const items = toggleRef.current ? [toggleRef.current, ...links] : links;
        const current = items.indexOf(
          document.activeElement as HTMLAnchorElement | HTMLButtonElement
        );
        event.preventDefault();
        items[
          (current + (event.shiftKey ? -1 : 1) + items.length) % items.length
        ]?.focus();
      }
    };
    document.addEventListener('keydown', keyboard);
    return () => document.removeEventListener('keydown', keyboard);
  }, [open]);

  return { open, setOpen, toggleRef, panelRef, donateRef };
}
