import type { ReactNode } from 'react';
import { AppHeader } from './app-header';
import { AppSidebar } from './app-sidebar';

export type AppShellProps = {
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => Promise<void> | void;
  profile: ReactNode;
  children: ReactNode;
};

export function AppShell({ collapsed, onCollapsedChange, profile, children }: AppShellProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader profile={profile} />
      <div className="flex flex-1">
        <AppSidebar collapsed={collapsed} onCollapsedChange={onCollapsedChange} />
        <main className="min-w-0 flex-1 bg-background p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
