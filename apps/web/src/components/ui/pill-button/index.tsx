'use client';

import type { ReactNode } from 'react';
import { pillVariants } from '@/styles/pill-variants';

type PillButtonProps = { pressed: boolean; onClick: () => void; children: ReactNode };

/** A filter pill that is a toggle button; the pressed one is `aria-pressed`, filled and bold. */
export function PillButton({ pressed, onClick, children }: PillButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={pillVariants({ selected: pressed })}
    >
      {children}
    </button>
  );
}
