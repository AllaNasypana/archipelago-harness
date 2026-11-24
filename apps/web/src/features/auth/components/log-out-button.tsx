'use client';

import { LogOut } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button-variants';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { useLogOut } from '../hooks/use-log-out';

/** `aria-disabled`, not `disabled`: the button keeps focus while the request is pending. */
export function LogOutButton() {
  const { messages } = useI18n();
  const { isPending, handleLogOut } = useLogOut();

  return (
    <button
      type="button"
      onClick={handleLogOut}
      aria-disabled={isPending ? 'true' : undefined}
      aria-busy={isPending ? 'true' : undefined}
      className={cn(buttonVariants({ variant: 'danger' }), 'w-full justify-start px-2')}
    >
      <LogOut aria-hidden="true" className="size-4" />
      {messages.appShell.logOut}
    </button>
  );
}
