'use client';

import { ChevronDown } from 'lucide-react';
import type { ComponentProps, KeyboardEvent } from 'react';
import { cn } from '@/lib/utils/cn';
import { openSelectOnEnter } from '@/lib/utils/select-enter-keydown';
import { fieldSurface } from './field-surface';

type SelectProps = ComponentProps<'select'> & {
  /** The empty option is a real choice ("All ..."), so it keeps the normal text colour. */
  plainEmpty?: boolean;
};

/** A native select; it is muted while its empty placeholder option shows, unless `plainEmpty`. */
export function Select({
  className,
  children,
  plainEmpty = false,
  onKeyDown,
  ...props
}: SelectProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLSelectElement>): void {
    onKeyDown?.(event);
    openSelectOnEnter(event);
  }

  return (
    <div className="relative">
      <select
        className={cn(
          fieldSurface,
          'h-10 cursor-pointer appearance-none pr-9',
          !plainEmpty && 'has-[option[value=""]:checked]:text-muted-foreground',
          className,
        )}
        {...props}
        onKeyDown={handleKeyDown}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  );
}
