'use client';

import { ChevronDown, CircleUser, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useI18n } from '@/features/i18n';
import { initialsOf } from '@/lib/utils/initials';

export type ProfileMenuProps = { fullName: string | null; onLogOut: () => void };

function Avatar({ initials }: { initials: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-medium text-accent-foreground"
    >
      {initials || <CircleUser className="size-5" />}
    </span>
  );
}

export function ProfileMenu({ fullName, onLogOut }: ProfileMenuProps) {
  const { locale, messages } = useI18n();
  const { appShell } = messages;
  const initials = fullName ? initialsOf(fullName, locale) : '';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          aria-label={fullName === null ? appShell.profile : undefined}
          className="px-0 sm:px-1"
        >
          <Avatar initials={initials} />
          {fullName !== null ? (
            <span className="sr-only text-sm font-medium md:not-sr-only">{fullName}</span>
          ) : null}
          <ChevronDown aria-hidden="true" className="hidden size-4 md:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel className="flex items-center gap-3">
          {fullName !== null ? <Avatar initials={initials} /> : null}
          <div className="min-w-0">
            {fullName !== null ? <p className="truncate text-sm font-medium">{fullName}</p> : null}
            <p className="text-sm text-muted-foreground">{appShell.personalWorkspace}</p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="danger" onChoose={onLogOut}>
          <LogOut aria-hidden="true" className="size-4" />
          {appShell.logOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
