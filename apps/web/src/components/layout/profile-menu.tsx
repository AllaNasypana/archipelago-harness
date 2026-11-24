'use client';

import { ChevronDown, CircleUser } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/features/i18n';
import { useProfileMenu } from '@/hooks/use-profile-menu';

export type ProfileMenuProps = { fullName: string | null; logOut: ReactNode };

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

export function ProfileMenu({ fullName, logOut }: ProfileMenuProps) {
  const { locale, messages } = useI18n();
  const { appShell } = messages;
  const { isOpen, toggle, panelId, buttonRef, rootRef, handleKeyDown, initials } = useProfileMenu(
    fullName,
    locale,
  );

  return (
    <div ref={rootRef} onKeyDown={handleKeyDown} className="relative">
      <Button
        ref={buttonRef}
        type="button"
        variant="ghost"
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-label={fullName === null ? appShell.profile : undefined}
        onClick={toggle}
        className="px-1"
      >
        <Avatar initials={initials} />
        {fullName !== null ? (
          <span className="sr-only text-sm font-medium md:not-sr-only">{fullName}</span>
        ) : null}
        <ChevronDown aria-hidden="true" className="hidden size-4 md:block" />
      </Button>
      {isOpen ? (
        <div
          id={panelId}
          className="absolute right-0 top-full z-30 mt-2 min-w-56 rounded-lg border border-border bg-card p-3 text-card-foreground shadow-md"
        >
          <div className="flex items-center gap-3">
            {fullName !== null ? <Avatar initials={initials} /> : null}
            <div className="min-w-0">
              {fullName !== null ? (
                <p className="truncate text-sm font-medium">{fullName}</p>
              ) : null}
              <p className="text-sm text-muted-foreground">{appShell.personalWorkspace}</p>
            </div>
          </div>
          <div className="my-2 border-t border-border" />
          {logOut}
        </div>
      ) : null}
    </div>
  );
}
