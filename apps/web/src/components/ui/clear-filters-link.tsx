'use client';

import type { ReactNode } from 'react';
import { ButtonLink } from '@/components/ui/button-link';
import { isModifiedClick } from '@/lib/utils/is-modified-click';
import { markFilterFocus } from '@/lib/utils/pending-filter-focus';

type ClearFiltersLinkProps = {
  href: string;
  variant: 'ghost' | 'outline';
  className?: string;
  focusControl: string;
  children: ReactNode;
};

/** Clear filters: removes itself, so the focus is marked for `focusControl` once the cleared list renders. */
export function ClearFiltersLink({
  href,
  variant,
  className,
  focusControl,
  children,
}: ClearFiltersLinkProps) {
  return (
    <ButtonLink
      href={href}
      variant={variant}
      className={className}
      scroll={false}
      onClick={(event) => {
        if (!isModifiedClick(event)) markFilterFocus({ control: focusControl, href });
      }}
    >
      {children}
    </ButtonLink>
  );
}
