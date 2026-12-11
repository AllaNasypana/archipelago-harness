'use client';

import { buttonVariants } from '@/components/ui/button-variants';
import { cn } from '@/lib/utils/cn';
import { useLocaleToggle } from '../../hooks/use-locale-toggle';

export function LocaleToggle() {
  const { label, options, handleSelect, focusRef } = useLocaleToggle('toggle');

  return (
    <div role="group" aria-label={label} className="flex items-center gap-1 text-sm">
      {options.map((option) => (
        <button
          key={option.locale}
          ref={option.isActive ? focusRef : undefined}
          type="button"
          lang={option.locale}
          aria-pressed={option.isActive}
          onClick={() => handleSelect(option.locale)}
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'sm' }),
            option.isActive ? 'font-semibold underline' : 'text-muted-foreground',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
