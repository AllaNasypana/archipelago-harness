import type { ReactNode } from 'react';
import { LocaleMenu, LocaleToggle } from '@/features/i18n';
import { BrandLink } from '@/components/layout/brand-link';
import { NavDrawer } from './nav-drawer';

export type AppHeaderProps = { profile: ReactNode };

export function AppHeader({ profile }: AppHeaderProps) {
  return (
    <header className="flex items-center gap-1 border-b bg-card px-2 py-2 sm:px-4">
      <NavDrawer />
      <BrandLink />
      <div className="ml-auto flex items-center gap-1 md:gap-3">
        <div className="hidden xs:flex">
          <LocaleToggle />
        </div>
        <div className="xs:hidden">
          <LocaleMenu />
        </div>
        <div aria-hidden="true" className="hidden h-6 w-px bg-border md:block" />
        {profile}
      </div>
    </header>
  );
}
