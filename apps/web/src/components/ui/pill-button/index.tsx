'use client';

import type { ReactNode } from 'react';
import { pillVariants } from '@/styles/pill-variants';

type PillButtonProps = {
  pressed: boolean;
  /** Left out by a Server Component, whose pills are disabled. */
  onClick?: () => void;
  disabled?: boolean;
  children: ReactNode;
};

/** A filter pill that is a toggle button; the pressed one is `aria-pressed`, filled and bold. */
export function PillButton({ pressed, onClick, disabled, children }: PillButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      disabled={disabled}
      className={pillVariants({ selected: pressed })}
    >
      {children}
    </button>
  );
}
