import { ChevronDown } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils/cn';
import { fieldSurface } from './field-surface';

type SelectProps = ComponentProps<'select'> & {
  /** The empty option is a real choice ("All ..."), so it keeps the normal text colour. */
  plainEmpty?: boolean;
};

/** A native select; it is muted while its empty placeholder option shows, unless `plainEmpty`. */
export function Select({ className, children, plainEmpty = false, ...props }: SelectProps) {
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
