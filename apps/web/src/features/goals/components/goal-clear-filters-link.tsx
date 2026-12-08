'use client';

import type { ReactNode } from 'react';
import { ButtonLink } from '@/components/ui/button-link';
import { isModifiedClick } from '@/lib/utils/is-modified-click';
import { markGoalFilterFocus } from '../utils/pending-goal-filter-focus';

type GoalClearFiltersLinkProps = {
  href: string;
  variant: 'ghost' | 'outline';
  className?: string;
  children: ReactNode;
};

/** Clear filters: removes itself, so the focus is marked for the Status select once the cleared list renders. */
export function GoalClearFiltersLink({
  href,
  variant,
  className,
  children,
}: GoalClearFiltersLinkProps) {
  return (
    <ButtonLink
      href={href}
      variant={variant}
      className={className}
      scroll={false}
      onClick={(event) => {
        if (!isModifiedClick(event)) markGoalFilterFocus({ control: 'status', href });
      }}
    >
      {children}
    </ButtonLink>
  );
}
