import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils/cn';
import { fieldSurface } from '@/components/ui/field-surface';

/** Same look as `Input`; the top padding gives back the 1 px `field-focus` adds to the border. */
export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      className={cn(
        fieldSurface,
        'min-h-24 resize-y py-2 focus-visible:pt-[calc(0.5rem-1px)]',
        className,
      )}
      {...props}
    />
  );
}
