'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { isModifiedClick } from '@/lib/utils/is-modified-click';

type PillLinkProps = {
  href: string;
  selected: boolean;
  onNavigate?: () => void;
  children: ReactNode;
  [dataAttribute: `data-${string}`]: string | undefined;
};

/**
 * A filter pill that is a link; the selected one is `aria-current="page"` and filled, not colour alone.
 * `onNavigate` runs on a plain click, not through `Link`'s `onNavigate`, which runs only inside the App Router.
 */
export function PillLink({ href, selected, onNavigate, children, ...rest }: PillLinkProps) {
  return (
    <Link
      href={href}
      onClick={(event) => {
        if (!isModifiedClick(event)) onNavigate?.();
      }}
      aria-current={selected ? 'page' : undefined}
      className={cn(
        'focus-ring inline-flex h-8 items-center rounded-full border px-3 text-sm transition-colors',
        selected
          ? 'border-primary bg-primary-soft font-medium text-primary'
          : 'border-input bg-card text-foreground hover:bg-muted active:bg-pressed',
      )}
      {...rest}
    >
      {children}
    </Link>
  );
}
