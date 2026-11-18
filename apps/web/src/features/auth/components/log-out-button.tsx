'use client';

import { LogOut } from 'lucide-react';
import { useI18n } from '@/features/i18n';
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
      className="focus-ring flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm text-destructive underline-offset-4 hover:underline aria-disabled:opacity-50"
    >
      <LogOut aria-hidden="true" className="size-4" />
      {messages.appShell.logOut}
    </button>
  );
}
