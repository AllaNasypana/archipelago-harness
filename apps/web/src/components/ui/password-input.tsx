'use client';

import { Eye, EyeOff } from 'lucide-react';
import type { ComponentProps } from 'react';
import { useI18n } from '@/features/i18n';
import { usePasswordVisibility } from '@/hooks/use-password-visibility';
import { cn } from '@/lib/utils/cn';
import { Button } from './button';
import { Input } from './input';

export function PasswordInput({ className, ...props }: Omit<ComponentProps<'input'>, 'type'>) {
  const { messages } = useI18n();
  const { isVisible, toggle } = usePasswordVisibility();
  const Icon = isVisible ? EyeOff : Eye;

  return (
    <div className="relative">
      <Input {...props} type={isVisible ? 'text' : 'password'} className={cn('pr-10', className)} />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={isVisible ? messages.fields.hidePassword : messages.fields.showPassword}
        onClick={toggle}
        className="absolute inset-y-0 right-0"
      >
        <Icon aria-hidden="true" className="size-4" />
      </Button>
    </div>
  );
}
