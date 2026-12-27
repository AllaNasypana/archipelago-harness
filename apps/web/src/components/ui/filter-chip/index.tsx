'use client';

import type { ReactElement, ReactNode } from 'react';
import { filterChipVariants } from '@/styles/filter-chip-variants';

type FilterChipProps = { pressed: boolean; onClick: () => void; children: ReactNode };

/** A toggle button that keeps one item of a filter shown (`aria-pressed`) or switched off. */
export function FilterChip({ pressed, onClick, children }: FilterChipProps): ReactElement {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={filterChipVariants({ pressed })}
    >
      {children}
    </button>
  );
}
