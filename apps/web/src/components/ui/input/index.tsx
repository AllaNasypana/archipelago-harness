import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils/cn';
import { fieldSurface } from '@/components/ui/field-surface';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(fieldSurface, 'h-10 min-w-0', className)} {...props} />;
}
