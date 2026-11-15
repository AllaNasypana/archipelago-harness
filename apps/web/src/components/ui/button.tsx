'use client';

import type { VariantProps } from 'class-variance-authority';
import { LoaderCircle } from 'lucide-react';
import type { ComponentProps } from 'react';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { buttonVariants } from './button-variants';

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & { isLoading?: boolean };

export function Button({
  variant,
  size,
  isLoading,
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  const { messages } = useI18n();

  return (
    <button
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
      disabled={disabled || isLoading}
      aria-busy={isLoading ? 'true' : undefined}
    >
      {isLoading ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : null}
      {children}
      {isLoading ? <span className="sr-only">{messages.common.loading}</span> : null}
    </button>
  );
}
