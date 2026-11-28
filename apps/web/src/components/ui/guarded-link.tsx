'use client';

import Link from 'next/link';
import type { ComponentProps } from 'react';
import { useGuardedNavigate } from '@/hooks/use-guarded-navigate';
import { isModifiedClick } from '@/lib/utils/is-modified-click';

type GuardedLinkProps = Omit<ComponentProps<typeof Link>, 'href' | 'onNavigate'> & { href: string };

/**
 * A `Link` that asks before leaving while a form has unsaved changes. It holds the click in
 * `onClick`, not `onNavigate`: `onNavigate` runs only inside the App Router and never for a
 * modified click (`link.md` → `onClick` vs `onNavigate`).
 */
export function GuardedLink({ href, onClick, ...props }: GuardedLinkProps) {
  const guardNavigation = useGuardedNavigate(href);

  return (
    <Link
      href={href}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || isModifiedClick(event)) return;
        guardNavigation(event);
      }}
      {...props}
    />
  );
}
