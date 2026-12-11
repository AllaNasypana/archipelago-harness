import type { ReactNode } from 'react';
import { LocaleToggle } from '@/features/i18n';
import { AuthFrame } from '@/components/layout/auth-frame';
import { Logo } from './logo';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <AuthFrame toggle={<LocaleToggle />} logo={<Logo />}>
      {children}
    </AuthFrame>
  );
}
