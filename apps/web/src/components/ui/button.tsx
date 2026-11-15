'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { LoaderCircle } from 'lucide-react';
import type { ComponentProps } from 'react';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';

const buttonVariants = cva(
  'focus-ring inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium disabled:pointer-events-none disabled:opacity-60',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground',
        outline: 'border border-input bg-card text-foreground shadow-sm',
        ghost: 'bg-transparent hover:bg-muted',
      },
      size: {
        default: 'h-10 px-4',
        icon: 'size-9',
      },
    },
    compoundVariants: [{ variant: 'default', size: 'default', className: 'shadow-sm' }],
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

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
