'use client';

import { Eye, EyeOff } from 'lucide-react';
import type { ComponentProps } from 'react';
import { useI18n } from '@/features/i18n';
import { usePasswordVisibility } from './use-password-visibility';
import { cn } from '@/lib/utils/cn';
import { Input } from '@/components/ui/input';

export function PasswordInput({ className, ...props }: Omit<ComponentProps<'input'>, 'type'>) {
  const { messages } = useI18n();
  const { isVisible, toggle } = usePasswordVisibility();
  const Icon = isVisible ? EyeOff : Eye;

  return (
    <div className="group relative">
      <Input {...props} type={isVisible ? 'text' : 'password'} className={cn('pr-10', className)} />
      <button
        type="button"
        aria-label={isVisible ? messages.fields.hidePassword : messages.fields.showPassword}
        onClick={toggle}
        className="absolute inset-y-0 right-0 size-10 cursor-pointer text-muted-foreground outline-none"
      >
        <Icon aria-hidden="true" className="mx-auto size-4" />
      </button>
    </div>
  );
}
