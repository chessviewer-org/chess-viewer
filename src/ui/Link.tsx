import type { ComponentProps, MouseEvent } from 'react';

import { useNavigate } from '@/lib/routing/hooks/useRouting';

interface LinkProps extends ComponentProps<'a'> {
  href: string;
  state?: unknown;
}

const opensElsewhere = (event: MouseEvent) =>
  event.button !== 0 ||
  event.ctrlKey ||
  event.metaKey ||
  event.shiftKey ||
  event.altKey;

export function Link({ href, state, onClick, children, ...anchor }: LinkProps) {
  const navigate = useNavigate();
  return (
    <a
      {...anchor}
      href={href}
      onClick={(event) => {
        if (opensElsewhere(event)) return;
        onClick?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        navigate(href, { state });
      }}
    >
      {children}
    </a>
  );
}
