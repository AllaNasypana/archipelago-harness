import type { ReactNode } from 'react';
import { LocaleToggle } from '@/features/i18n';
import { BrandLink } from './brand-link';
import { NavDrawer } from './nav-drawer';

export type AppHeaderProps = { profile: ReactNode };

export function AppHeader({ profile }: AppHeaderProps) {
  return (
    <header className="flex items-center gap-1 border-b bg-card px-4 py-2">
      <NavDrawer />
      <BrandLink />
      <div className="ml-auto flex items-center gap-1 md:gap-3">
        <LocaleToggle />
        <div aria-hidden="true" className="hidden h-6 w-px bg-border md:block" />
        {profile}
      </div>
    </header>
  );
}
