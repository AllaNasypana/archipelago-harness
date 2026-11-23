'use client';

import type { VariantProps } from 'class-variance-authority';
import { LoaderCircle } from 'lucide-react';
import type { ComponentProps } from 'react';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { buttonVariants } from './button-variants';

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & { isLoading?: boolean; keepFocus?: boolean };

export function Button({
  variant,
  size,
  isLoading,
  keepFocus,
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  const { messages } = useI18n();
  const isDisabled = disabled || isLoading;

  return (
    <button
      className={cn(
        buttonVariants({ variant, size }),
        keepFocus && 'aria-disabled:pointer-events-none aria-disabled:opacity-50',
        className,
      )}
      {...props}
      disabled={keepFocus ? undefined : isDisabled}
      aria-disabled={keepFocus && isDisabled ? 'true' : undefined}
      aria-busy={isLoading ? 'true' : undefined}
    >
      {isLoading ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : null}
      {children}
      {isLoading ? ' ' : null}
      {isLoading ? <span className="sr-only">{messages.common.loading}</span> : null}
    </button>
  );
}
