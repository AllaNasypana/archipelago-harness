import type { ReactNode } from 'react';
import { LocaleToggle } from '@/features/i18n';
import { Logo } from './logo';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background px-4 py-6">
      <div className="mx-auto flex w-full max-w-md justify-end">
        <LocaleToggle />
      </div>
      <main className="mx-auto w-full max-w-md pt-8">
        <div className="card flex w-full flex-col gap-6">
          <div className="flex justify-center">
            <Logo />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
