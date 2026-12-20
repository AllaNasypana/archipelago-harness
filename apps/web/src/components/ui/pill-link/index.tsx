'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { isModifiedClick } from '@/lib/utils/is-modified-click';
import { pillVariants } from '@/styles/pill-variants';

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
      className={pillVariants({ selected })}
      {...rest}
    >
      {children}
    </Link>
  );
}
