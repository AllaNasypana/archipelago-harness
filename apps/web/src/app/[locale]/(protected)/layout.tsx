import { Suspense, type ReactNode } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { PageRereadListener } from '@/components/layout/page-reread-listener';
import { readSidebarCollapsed, setSidebarCookie } from '@/features/app-shell';
import { ShellProfile, ShellProfileMenu, SignedOutListener } from '@/features/auth';
import { resolveLocale } from '@/features/i18n';

// The sidebar cookie is read here, outside <Suspense>, so the server renders the stored state.
export const instant = false;

type ProtectedLayoutProps = { children: ReactNode; params: Promise<{ locale: string }> };

// No session check and no <Suspense> around `children`: pages decide the verdict (AC-6).
export default async function ProtectedLayout({ children, params }: ProtectedLayoutProps) {
  const locale = await resolveLocale(params);
  const collapsed = await readSidebarCollapsed();

  return (
    <AppShell
      collapsed={collapsed}
      onCollapsedChange={setSidebarCookie}
      profile={
        <Suspense fallback={<ShellProfileMenu fullName={null} />}>
          <ShellProfile locale={locale} />
        </Suspense>
      }
    >
      <SignedOutListener />
      <PageRereadListener />
      {children}
    </AppShell>
  );
}
